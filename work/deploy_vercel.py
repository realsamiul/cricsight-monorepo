#!/usr/bin/env python3
"""
Package the Nitro node-server build into a Vercel Build Output API v3 tree
and deploy it.

Vercel's Build Output API expects:
  .vercel/output/config.json
  .vercel/output/static/**            -> served as-is
  .vercel/output/functions/<name>.func/
        .vc-config.json               -> { runtime, handler, launcherType }
        <bundled files>               -> the server itself

A raw file upload has no function manifest, which is why every route 404s:
nothing routes the request into the Node entry.

Usage: python3 deploy_vercel.py [project-name]
"""
import hashlib
import json
import os
import shutil
import sys
import urllib.request

APP = "/root/cricket/app"
OUT = f"{APP}/.output"
STAGE = "/tmp/vercel-out"
BASH = os.path.expanduser("~/.bashrc")


def token_from_bashrc(key):
    for line in open(BASH):
        if line.strip().startswith(f"export {key}="):
            return line.split("=", 1)[1].strip().strip('"').strip("'")
    raise SystemExit(f"{key} missing")


TOKEN = token_from_bashrc("VERCEL_TOKEN")
PROJECT = sys.argv[1] if len(sys.argv) > 1 else "cricsight"


def stage():
    if os.path.exists(STAGE):
        shutil.rmtree(STAGE)
    out = os.path.join(STAGE, ".vercel", "output")
    fn = os.path.join(out, "functions", "index.func")
    static = os.path.join(out, "static")
    os.makedirs(fn, exist_ok=True)
    os.makedirs(static, exist_ok=True)

    # static assets
    pub = os.path.join(OUT, "public")
    if os.path.isdir(pub):
        for name in os.listdir(pub):
            src = os.path.join(pub, name)
            dst = os.path.join(static, name)
            if os.path.isdir(src):
                shutil.copytree(src, dst)
            else:
                shutil.copy2(src, dst)

    # server bundle
    srv = os.path.join(OUT, "server")
    for name in os.listdir(srv):
        src = os.path.join(srv, name)
        dst = os.path.join(fn, name)
        if os.path.isdir(src):
            shutil.copytree(src, dst)
        else:
            shutil.copy2(src, dst)

    # package.json so Node treats .mjs correctly
    pkg_src = os.path.join(OUT, "package.json")
    if os.path.exists(pkg_src):
        shutil.copy2(pkg_src, os.path.join(fn, "package.json"))
    else:
        with open(os.path.join(fn, "package.json"), "w") as f:
            json.dump({"type": "module", "main": "index.mjs"}, f)

    # function config: run the Node entry as a serverless function
    vc = {
        "runtime": "nodejs22.x",
        "handler": "index.mjs",
        "launcherType": "Nodejs",
        "shouldAddHelpers": True,
        "supportsResponseStreaming": True,
    }
    with open(os.path.join(fn, ".vc-config.json"), "w") as f:
        json.dump(vc, f, indent=2)

    # route every request into the function; static is served first automatically
    # Vercel serves `static/` BEFORE routes are considered, so static assets
    # must not be matched by the catch-all. `handle: filesystem` makes that
    # explicit: if a path exists on disk, serve it; only otherwise invoke the
    # SSR function. Without this, every mp4/jpg came back as a 500 from the
    # Node function instead of a 200 from the CDN.
    config = {
        "version": 3,
        "routes": [
            {"handle": "filesystem"},
            {"src": "/(.*)", "dest": "/index"},
        ],
    }
    with open(os.path.join(out, "config.json"), "w") as f:
        json.dump(config, f, indent=2)

    print("staged:", STAGE)
    return STAGE


def api(path, data=None, method=None, raw=False):
    url = "https://api.vercel.com" + path
    headers = {"Authorization": f"Bearer {TOKEN}"}
    body = None
    if data is not None:
        body = json.dumps(data).encode()
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    import time
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=240) as r:
                return json.loads(r.read())
        except urllib.error.HTTPError as e:
            raise SystemExit(f"HTTP {e.code} on {path}\n{e.read().decode()[:600]}")
        except Exception:
            if attempt == 3:
                raise
            time.sleep(2 * (attempt + 1))


def walk(root):
    files = []
    for base, _, names in os.walk(root):
        for n in names:
            full = os.path.join(base, n)
            files.append((os.path.relpath(full, STAGE), full))
    return sorted(files)


def upload_one(data, sha):
    """POST bytes to /v2/files with retries; 409 means Vercel already has it."""
    import time
    last = None
    for attempt in range(4):
        try:
            req = urllib.request.Request(
                "https://api.vercel.com/v2/files",
                data=data,
                headers={
                    "Authorization": f"Bearer {TOKEN}",
                    "Content-Type": "application/octet-stream",
                    "x-vercel-digest": sha,
                    "Content-Length": str(len(data)),
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=240) as r:
                r.read()
            return True
        except urllib.error.HTTPError as e:
            if e.code == 409:
                return True
            last = f"HTTP {e.code}"
        except Exception as e:
            last = str(e)[:80]
        time.sleep(1.5 * (attempt + 1))
    print(f"    give up ({last})")
    return False


def upload(files):
    manifest = []
    for i, (rel, full) in enumerate(files):
        data = open(full, "rb").read()
        sha = hashlib.sha1(data).hexdigest()
        manifest.append({"file": rel, "sha": sha, "size": len(data)})
        upload_one(data, sha)
        if i % 100 == 0:
            print(f"  {i}/{len(files)}")
    return manifest


def main():
    stage()
    files = walk(STAGE)
    print(f"files: {len(files)}")
    manifest = upload(files)

    res = api("/v13/deployments", {
        "name": PROJECT,
        "version": 2,
        "files": manifest,
        "projectSettings": {
            "framework": None,
            "buildCommand": None,
            "outputDirectory": None,
            "installCommand": None,
        },
        "target": "production",
    }, method="POST")
    print("deployment:", res.get("id"))
    print("url:", res.get("url"))
    with open("/tmp/vercel-last.json", "w") as f:
        json.dump(res, f, indent=2)


if __name__ == "__main__":
    main()
