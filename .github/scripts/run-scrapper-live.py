"""Run the live suite with only its allowlisted provider credentials."""

import json
import os
from pathlib import Path
import subprocess
import sys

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


def read_credentials():
    result = subprocess.run(
        ["doppler", "secrets", "get", *PROVIDER_KEYS, "--json"],
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        raise SystemExit("Could not read the required Scrapper provider credentials.")
    try:
        data = json.loads(result.stdout)
    except json.JSONDecodeError:
        raise SystemExit("Doppler returned an invalid provider credential response.") from None
    credentials = {}
    for source, name in PROVIDER_KEYS.items():
        entry = data.get(source)
        value = entry.get("computed") if isinstance(entry, dict) else None
        if not isinstance(value, str) or not value.strip() or value.startswith("${"):
            raise SystemExit(f"Missing or unresolved provider credential: {source}")
        credentials[name] = value
    return credentials


def main():
    credentials = read_credentials()
    if os.environ.get("GITHUB_ACTIONS") == "true":
        for value in credentials.values():
            escaped = value.replace("%", "%25").replace("\r", "%0D").replace("\n", "%0A")
            print(f"::add-mask::{escaped}", flush=True)
    env = {key: value for key, value in os.environ.items() if not key.startswith("DOPPLER_")}
    env.update(credentials)
    return subprocess.run(
        ["uv", "run", "--locked", "--extra", "test", "pytest", "-m", "live", "--tb=short", "-rsx"],
        cwd=ROOT / "apps" / "scrapper",
        env=env,
    ).returncode


if __name__ == "__main__":
    sys.exit(main())
