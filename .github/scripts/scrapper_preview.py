"""Pin the PR's immutable Vercel deployment before workers start."""

import json
import os
import re
from pathlib import Path
from time import monotonic, sleep
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

_REVISION = re.compile(r"[0-9a-f]{40}")
_ALIAS = re.compile(
    r"\[Preview\]\(https://(scrapper-git-[a-z0-9-]+-kinmongsang\.vercel\.app)/?\)"
)
_DEPLOYMENT = re.compile(r"scrapper-[a-z0-9]+-kinmongsang\.vercel\.app")
_REVISION_HEADER = "X-Foundly-Scrapper-Revision"


class _NoRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def _preview_aliases(comments):
    return dict.fromkeys(
        alias
        for comment in reversed(comments)
        if isinstance(comment, dict)
        and isinstance(comment.get("user"), dict)
        and comment["user"].get("login") == "vercel[bot]"
        and comment["user"].get("type") == "Bot"
        and isinstance(comment.get("body"), str)
        for alias in _ALIAS.findall(comment["body"])
    )


def pin_preview(repository, pull_number, sha, github_token, wait_seconds=120):
    """Return one credential-free, exact-commit deploy URL or fail preflight."""
    if (
        repository != "sacerestoo/link-in-bio"
        or not re.fullmatch(r"[1-9][0-9]*", pull_number)
        or not _REVISION.fullmatch(sha)
        or not github_token
    ):
        raise RuntimeError("Missing Scrapper Preview PR, revision, or GitHub token.")
    opener = build_opener(_NoRedirects())
    comments_url = (
        f"https://api.github.com/repos/{repository}/issues/{pull_number}/comments"
        "?per_page=100"
    )
    github_request = Request(
        comments_url,
        headers={
            "Authorization": f"Bearer {github_token}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        },
    )
    observed = "no Scrapper revision received"
    deadline = monotonic() + wait_seconds

    def fetch(request):
        remaining = deadline - monotonic()
        if remaining <= 0:
            raise TimeoutError
        return opener.open(request, timeout=min(6, remaining))

    while monotonic() < deadline:
        try:
            with fetch(github_request) as response:
                comments = json.loads(response.read(2_000_000))
        except HTTPError as error:
            if error.code in {401, 403, 404}:
                raise RuntimeError(
                    f"GitHub PR comments unavailable for #{pull_number} (HTTP {error.code})."
                ) from None
            comments = []
        except (URLError, TimeoutError, ValueError):
            comments = []
        if isinstance(comments, list):
            for alias in _preview_aliases(comments):
                try:
                    with fetch(Request(f"https://{alias}/api/metadata")) as response:
                        revision = response.headers.get(_REVISION_HEADER, "")
                        deployment = response.headers.get(
                            "X-Foundly-Scrapper-Deployment", ""
                        )
                    if _REVISION.fullmatch(revision):
                        observed = revision[:12]
                    if revision != sha or not _DEPLOYMENT.fullmatch(deployment):
                        continue
                    endpoint = f"https://{deployment}/api/metadata"
                    with fetch(Request(endpoint)) as response:
                        if response.headers.get(_REVISION_HEADER) == sha:
                            return endpoint
                except (URLError, TimeoutError):
                    continue
        sleep(min(5, max(0, deadline - monotonic())))
    raise RuntimeError(
        f"Could not verify Scrapper Preview for PR #{pull_number}: "
        f"expected {sha[:12]}, last observed {observed}."
    )


def verify_preview_auth(endpoint, token):
    """Reject missing or mismatched deploy credentials before the provider suite."""
    expected = re.fullmatch(r"https://([^/]+)/api/metadata", endpoint)
    if not expected or not _DEPLOYMENT.fullmatch(expected[1]):
        raise RuntimeError("Refusing to send a token to an unverified Preview host.")
    if not token or not token.strip() or "\r" in token or "\n" in token:
        raise RuntimeError("Missing or invalid Scrapper Preview token.")
    request = Request(
        endpoint,
        data=b"{}",
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with build_opener(_NoRedirects()).open(request, timeout=12):
            pass
    except HTTPError as error:
        if error.code == 400:
            return  # The empty request was rejected only after auth; no provider call.
        if error.code == 503:
            raise RuntimeError(
                "Vercel Scrapper Preview is missing SCRAPPER_API_TOKEN."
            ) from None
        if error.code == 401:
            raise RuntimeError(
                "Vercel Scrapper Preview token does not match the CI Preview token."
            ) from None
        raise RuntimeError(
            f"Vercel Preview auth preflight returned HTTP {error.code}."
        ) from None
    except (URLError, TimeoutError):
        raise RuntimeError(
            "Vercel Preview auth preflight could not reach the deployment."
        ) from None
    raise RuntimeError("Vercel Preview accepted the invalid preflight payload.")


def main():
    """Expose only the verified immutable URL to the calling workflow."""
    token = os.environ.get("SCRAPPER_PREVIEW_API_TOKEN", "")
    if not token.strip():
        raise SystemExit("Missing SCRAPPER_PREVIEW_API_TOKEN.")
    try:
        endpoint = pin_preview(
            os.environ.get("GITHUB_REPOSITORY", ""),
            os.environ.get("RELEASE_PR_NUMBER", ""),
            os.environ.get("GITHUB_SHA", ""),
            os.environ.get("GH_TOKEN", ""),
        )
        verify_preview_auth(endpoint, token)
    except RuntimeError as error:
        raise SystemExit(str(error)) from None
    if output := os.environ.get("GITHUB_OUTPUT"):
        with Path(output).open("a", encoding="utf-8") as file:
            file.write(f"url={endpoint}\n")
    else:
        print(endpoint)


if __name__ == "__main__":
    main()
