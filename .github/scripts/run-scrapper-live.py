"""Run the live suite with only its allowlisted provider credentials."""

import json
import os
import subprocess
import sys
from pathlib import Path

from scrapper_preview import pin_preview, verify_preview_auth

ROOT = Path(__file__).resolve().parents[2]
PROVIDER_KEYS = {
    "SCRAPPER__CHZZK_CLIENT_ID": "CHZZK_CLIENT_ID",
    "SCRAPPER__CHZZK_CLIENT_SECRET": "CHZZK_CLIENT_SECRET",
    "SCRAPPER__GITHUB_TOKEN": "GITHUB_TOKEN",
    "SCRAPPER__PRODUCT_HUNT_TOKEN": "PRODUCT_HUNT_TOKEN",
    "SCRAPPER__YOUTUBE_API_KEY": "YOUTUBE_API_KEY",
    "TOKEN_MANAGER__TWITCH_CLIENT_ID": "TWITCH_CLIENT_ID",
    "TOKEN_MANAGER__TWITCH_CLIENT_SECRET": "TWITCH_CLIENT_SECRET",
}


def read_credentials(preview=False):
    names = dict(PROVIDER_KEYS)
    if preview:
        names["SCRAPPER__PREVIEW_API_TOKEN"] = "SCRAPPER_PREVIEW_API_TOKEN"
    result = subprocess.run(
        ["doppler", "secrets", "get", *names, "--json"],
        check=False,
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        raise SystemExit("Could not read the required Scrapper provider credentials.")
    try:
        data = json.loads(result.stdout)
    except json.JSONDecodeError:
        raise SystemExit(
            "Doppler returned an invalid provider credential response."
        ) from None
    credentials = {}
    for source, name in names.items():
        entry = data.get(source)
        value = entry.get("computed") if isinstance(entry, dict) else None
        if not isinstance(value, str) or not value.strip() or value.startswith("${"):
            raise SystemExit(f"Missing or unresolved provider credential: {source}")
        credentials[name] = value
    return credentials


def main():
    preview_live = sys.argv[1:] == ["--preview-live"]
    if len(sys.argv) != 1 and not preview_live:
        raise SystemExit("Usage: run-scrapper-live.py [--preview-live]")
    endpoint = ""
    if preview_live:
        try:
            endpoint = pin_preview(
                os.environ.get("GITHUB_REPOSITORY", ""),
                os.environ.get("RELEASE_PR_NUMBER", ""),
                os.environ.get("GITHUB_SHA", ""),
                os.environ.get("GH_TOKEN", ""),
            )
        except RuntimeError as error:
            raise SystemExit(str(error)) from None
        print("Exact Scrapper Preview deployment verified.", flush=True)
    credentials = read_credentials(preview_live)
    if os.environ.get("GITHUB_ACTIONS") == "true":
        for value in credentials.values():
            escaped = (
                value.replace("%", "%25").replace("\r", "%0D").replace("\n", "%0A")
            )
            print(f"::add-mask::{escaped}", flush=True)
    if preview_live:
        try:
            verify_preview_auth(endpoint, credentials["SCRAPPER_PREVIEW_API_TOKEN"])
        except RuntimeError as error:
            raise SystemExit(str(error)) from None
    env = {
        key: value
        for key, value in os.environ.items()
        if not key.startswith("DOPPLER_") and key != "GH_TOKEN"
    }
    env.update(credentials)
    env["PYTHONPATH"] = str(ROOT / "apps" / "scrapper")
    command = ["pytest", "-m", "live", "--tb=short", "-rsx"]
    if preview_live:
        env["SCRAPPER_TEST_TRANSPORT"] = "preview"
        env["SCRAPPER_PREVIEW_URL"] = endpoint
        workers = int(env.get("SCRAPPER_LIVE_WORKERS", "4"))
        if not 1 <= workers <= 12:
            raise SystemExit("SCRAPPER_LIVE_WORKERS must be between 1 and 12.")
        command.extend(["-n", str(workers), "--dist", "loadgroup"])
    if report_dir := os.environ.get("SCRAPPER_REPORT_DIR"):
        command.extend(["--junitxml", str(Path(report_dir) / "live.xml")])
    return subprocess.run(
        ["uv", "run", "--locked", "--extra", "test", *command],
        check=False,
        cwd=ROOT / "apps" / "scrapper",
        env=env,
    ).returncode


if __name__ == "__main__":
    sys.exit(main())
