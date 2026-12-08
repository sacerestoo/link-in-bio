"""Resolve the immutable Vercel Preview endpoint for a Foundly dev commit."""

import os
import re
import subprocess
from functools import lru_cache
from pathlib import Path
from time import sleep
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

PREVIEW_URL = "https://scrapper-git-dev-kinmongsang.vercel.app/api/metadata"
REVISION_HEADER = "X-Foundly-Scrapper-Revision"
PRODUCTION_URL = "https://scrapper.foundly.cc/api/metadata"
ROOT = Path(__file__).resolve().parents[2]


def equivalent_inputs(revision: str, candidate: str) -> bool:
    return (
        subprocess.run(
            [
                "sh",
                str(Path(__file__).with_name("compare-deploy-inputs.sh")),
                revision,
                candidate,
            ],
            cwd=ROOT,
            check=False,
        ).returncode
        == 0
    )


class NoRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


@lru_cache(maxsize=1)
def resolve_preview(sha: str, allow_reuse: bool = False) -> tuple[str, str]:
    if not re.fullmatch(r"[0-9a-f]{40}", sha):
        raise ValueError("Missing or invalid Preview commit SHA.")
    opener = build_opener(NoRedirects())
    for attempt in range(25):
        try:
            with opener.open(Request(PREVIEW_URL), timeout=12) as response:
                deployment = response.headers.get("X-Foundly-Scrapper-Deployment", "")
                revision = response.headers.get(REVISION_HEADER, "")
                if (
                    re.fullmatch(r"[0-9a-f]{40}", revision)
                    and (
                        revision == sha
                        or (allow_reuse and equivalent_inputs(revision, sha))
                    )
                    and re.fullmatch(
                        r"scrapper-[a-z0-9]+-kinmongsang\.vercel\.app", deployment
                    )
                ):
                    endpoint = f"https://{deployment}/api/metadata"
                    with opener.open(Request(endpoint), timeout=12) as pinned:
                        if pinned.headers.get(REVISION_HEADER) == revision:
                            return endpoint, revision
        except (URLError, TimeoutError):
            pass
        if attempt < 24:
            sleep(6)
    raise RuntimeError(
        "Could not find a pinned Preview matching the candidate Scrapper inputs."
    )


@lru_cache(maxsize=1)
def preview_for_release(sha: str, base: str) -> tuple[str, str]:
    return resolve_preview(sha, allow_reuse=equivalent_inputs(base, sha))


def active_production_revision(sha: str, allow_reuse: bool) -> str:
    if not re.fullmatch(r"[0-9a-f]{40}", sha):
        raise ValueError("Missing or invalid production commit SHA.")
    opener = build_opener(NoRedirects())
    for attempt in range(25):
        try:
            with opener.open(Request(PRODUCTION_URL), timeout=12) as response:
                revision = response.headers.get(REVISION_HEADER, "")
                if re.fullmatch(r"[0-9a-f]{40}", revision) and (
                    revision == sha
                    or (allow_reuse and equivalent_inputs(revision, sha))
                ):
                    return revision
        except (URLError, TimeoutError):
            pass
        if attempt < 24:
            sleep(6)
    raise RuntimeError("Vercel production did not serve the candidate Scrapper inputs.")


def verify_credentials(endpoint: str, sha: str, token: str) -> None:
    # An authenticated empty JSON object is rejected before any provider request.
    if not token or token.startswith("${"):
        raise RuntimeError("The shared Scrapper token is not configured.")
    request = Request(
        endpoint,
        data=b"{}",
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {token}",
        },
        method="POST",
    )
    try:
        with build_opener(NoRedirects()).open(request, timeout=12):
            pass
    except HTTPError as error:
        if error.code == 400 and error.headers.get(REVISION_HEADER) == sha:
            return
        raise RuntimeError(
            f"Preview rejected the shared Scrapper token check (HTTP {error.code})."
        ) from None
    except (URLError, TimeoutError):
        raise RuntimeError(
            "Preview token check could not reach the pinned deployment."
        ) from None
    raise RuntimeError("Unexpected response from the Preview token check.")


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", choices=("preview", "production"))
    args = parser.parse_args()
    if args.target == "preview":
        candidate = os.environ["CANDIDATE_SHA"]
        endpoint, revision = preview_for_release(
            candidate, os.environ.get("BASE_SHA", "")
        )
        verify_credentials(
            endpoint, revision, os.environ.get("SERVER__SCRAPPER_API_TOKEN", "")
        )
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as output:
            print(f"url={endpoint}", file=output)
    else:
        if os.environ.get("GITHUB_REF") != "refs/heads/main":
            raise SystemExit("Scrapper production verification requires main.")
        candidate = os.environ["GITHUB_SHA"]
        active = active_production_revision(candidate, allow_reuse=True)
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as output:
            print(f"deployed={'true' if active == candidate else 'false'}", file=output)
        print(f"Verified active Vercel Scrapper revision: {active}")
