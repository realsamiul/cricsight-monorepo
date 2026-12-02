#!/usr/bin/env python3
"""
Deploy a Next.js app to an existing Vercel project from local source.

Uploads the source tree (not node_modules, not .next) and lets Vercel run the
build with the project's own settings, which is how a git-connected project
normally behaves.

Usage: python3 deploy_next.py <app-dir> <vercel-project-name>
"""
import hashlib
import json
import os
import sys
import urllib.request

BASH = os.path.expanduser("~/.bashrc")


def token_from_bashrc(key):
    for line in open(BASH):
        if line.strip().startswith(f"export {key}="):
            return line.split("=", 1)[1].strip().strip('"').strip("'")
    raise SystemExit(f"{key} missing")


TOKEN = token_from_bashrc("VERCEL_TOKEN")
APP = sys.argv[1]
PROJECT = sys.argv[2]

SKIP_DIRS = {
    "node_modules", ".next", ".git", ".output", ".vercel",
    ".turbo", "dist", "build", "coverage", ".DS_Store",
}
SKIP_FILES = {".env", ".env.local", ".env.production", "next-env.d.ts"}


def walk(root):
    out = []
    for base, dirs, names in os.walk(root):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for n in names:
            if n in SKIP_FILES:
                continue
            full = os.path.join(base, n)
            out.append((os.path.relpath(full, root), full))
    return sorted(out)


def api(path, data=None, method=None):
    url = "https://api.vercel.com" + path
    headers = {"Authorization": f"Bearer {TOKEN}"}
    body = None
    if data is not None:
        body = json.dumps(data).encode()
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        raise SystemExit(f"HTTP {e.code} on {path}\n{e.read().decode()[:600]}")


def main():
    files = walk(APP)
    print(f"source files: {len(files)}")

    manifest = []
    for rel, full in files:
        data = open(full, "rb").read()
        sha = hashlib.sha1(data).hexdigest()
        manifest.append({"file": rel, "sha": sha, "size": len(data)})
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
            urllib.request.urlopen(req, timeout=300).read()
        except urllib.error.HTTPError as e:
            if e.code != 409:
                print(f"  {rel}: HTTP {e.code}")

    res = api("/v13/deployments", {
        "name": PROJECT,
        "version": 2,
        "files": manifest,
        "target": "production",
        "projectSettings": {"framework": "nextjs"},
    }, method="POST")
    print("deployment:", res.get("id"))
    print("url:", res.get("url"))
    with open("/tmp/vercel-pp.json", "w") as f:
        json.dump(res, f, indent=2)


if __name__ == "__main__":
    main()
