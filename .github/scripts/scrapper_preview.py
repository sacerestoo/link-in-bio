"""Pin the PR's immutable Vercel deployment before workers start."""

import json
import re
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
