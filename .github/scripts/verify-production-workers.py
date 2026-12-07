"""Confirm the active production Cloudflare Workers match the deployed commit."""

import json
import os
import re
import subprocess

WORKERS = {"foundly": "foundly-web", "foundly-server": "foundly-server", "foundly-cron": "foundly-cron"}


def wrangler(*args):
    return json.loads(subprocess.check_output(["bunx", "wrangler", *args, "--json"], text=True))


def verify(sha):
    if not re.fullmatch(r"[a-f0-9]{40}", sha):
        raise ValueError("Production deployment commit is missing or invalid.")
    for name, prefix in WORKERS.items():
        active = wrangler("deployments", "status", "--name", name)["versions"]
        if len(active) != 1 or active[0]["percentage"] != 100:
            raise ValueError(f"Expected a single fully active Worker: {name}.")
        version = wrangler("versions", "view", active[0]["version_id"], "--name", name)
        release = next(
            (b.get("text") for b in version["resources"]["bindings"]
             if b["name"] == "SENTRY_RELEASE" and b["type"] == "plain_text"),
            None,
        )
        if release != f"{prefix}@{sha}":
            raise ValueError(f"Active Worker is not the expected production release: {name}.")
        print(f"Verified active production version: {name}.")


if __name__ == "__main__":
    verify(os.environ.get("GITHUB_SHA", ""))
