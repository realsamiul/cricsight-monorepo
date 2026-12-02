"""
Deploy the CricSight cricket app to Modal.

Build first:   cd app && npx vite build
Then deploy:   MODAL_PROFILE=samiulkarim modal deploy ../work/modal_deploy.py
"""
import modal
import subprocess
import os

APP_DIR = "/root/cricket/app"
OUT_DIR = f"{APP_DIR}/.output"

app = modal.App("cricsight")

# node:22-slim ships a modern Node; the Debian apt package is v18 and the
# Nitro bundle needs >=20.
image = (
    modal.Image.from_registry("node:22-slim", add_python="3.12")
    .add_local_dir(OUT_DIR, remote_path="/root/app")
)

@app.function(
    image=image,
    min_containers=1,
    timeout=60 * 30,
    cpu=1,
    memory=1024,
)
@modal.web_server(3000, startup_timeout=120)
def web():
    env = {**os.environ, "PORT": "3000", "HOST": "0.0.0.0",
           "NITRO_PORT": "3000", "NITRO_HOST": "0.0.0.0"}
    subprocess.Popen(
        ["node", "/root/app/server/index.mjs"],
        cwd="/root/app", env=env,
    )
