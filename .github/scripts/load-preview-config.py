"""Allowlist two Preview values; never import production or echo credentials."""

import json
import os
import re
import subprocess
from pathlib import Path

KEYS = {
    "SCRAPPER__PREVIEW_API_TOKEN": "SCRAPPER_PREVIEW_API_TOKEN",
    "WEB__VITE_MAPBOX_ACCESS_TOKEN": "PREVIEW_MAPBOX_PUBLIC_TOKEN",
}


def main():
    result = subprocess.run(
        [
            "doppler",
            "secrets",
            "get",
            "--project",
            "foundly",
            "--config",
            "stg",
            "--json",
            *KEYS,
        ],
        check=False,
        capture_output=True,
        text=True,
    )
    if result.returncode:
        raise SystemExit(
            "Could not read the allowlisted Preview settings from Doppler staging."
        )
    try:
        data = json.loads(result.stdout)
    except ValueError as exc:
        raise SystemExit("Doppler Preview config response was invalid.") from exc
    values = {}
    for source, target in KEYS.items():
        item = data.get(source)
        value = item.get("computed") if isinstance(item, dict) else None
        if (
            not isinstance(value, str)
            or not value.strip()
            or "\r" in value
            or "\n" in value
            or value.startswith("${")
        ):
            raise SystemExit(f"Missing or invalid Preview config: {source}")
        if target == "PREVIEW_MAPBOX_PUBLIC_TOKEN" and not re.fullmatch(
            r"pk\.[A-Za-z0-9._-]+", value
        ):
            raise SystemExit("Preview Mapbox requires a public pk token.")
        print(f"::add-mask::{value.replace('%', '%25')}", flush=True)
        values[target] = value
    with Path(os.environ["GITHUB_ENV"]).open("a", encoding="utf8") as env:
        for key, value in values.items():
            env.write(f"{key}={value}\n")


if __name__ == "__main__":
    main()
