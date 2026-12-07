"""Run the provider assertions through the exact commit's deployed HTTP API."""

import json
import os
import re
from functools import lru_cache
from time import sleep
from typing import cast
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

import pytest

from contracts.response import MetadataResponse, validate_provider_data

PREVIEW_URL = "https://scrapper-git-dev-kinmongsang.vercel.app/api/metadata"
REVISION_HEADER = "X-Foundly-Scrapper-Revision"
_SAFE_DIAGNOSTIC = re.compile(r"[a-zA-Z0-9_ .,:;/()+-]{1,400}")
_PUBLIC_ACCESS_STATUS = {
    "behance": {403},
    "linkedin": {429},
    "patreon": {403},
    "substack": {403},
    "threads": {429},
    "x": {403},
}


class _NoRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def _confirmed_external_limit(
    provider: object, target: object, status: str, reason: str
) -> bool:
    if not isinstance(provider, str):
        return False
    if reason == "login_required":
        return provider == "instagram" and target == "profile" and status == "403"
    if reason == "resource_unavailable":
        return provider == "twitch" and target == "video" and status == "404"
    if reason == "challenge" and provider == "dribbble" and target == "shot":
        return status == "202"
    return (
        reason in {"upstream_status", "challenge"}
        and status.isdecimal()
        and int(status) in _PUBLIC_ACCESS_STATUS.get(provider, set())
    )


def _http_failure(error: HTTPError, sha: str) -> str:
    if error.headers.get(REVISION_HEADER) != sha:
        return f"HTTP {error.code}, unexpected Preview revision"
    if error.code == 502:
        try:
            obj = json.loads(error.read(4096))
        except ValueError:
            obj = None
        if (
            isinstance(obj, dict)
            and obj.get("code") == "PROVIDER_DATA_CONTRACT_MISMATCH"
        ):
            detail = obj.get("diagnostic")
            if isinstance(detail, str) and _SAFE_DIAGNOSTIC.fullmatch(detail):
                return f"HTTP 502; {detail}"
    return f"HTTP {error.code} from deployed Preview"


@lru_cache(maxsize=1)
def _candidate_url(sha: str) -> str:
    opener = build_opener(_NoRedirects())
    for attempt in range(25):
        try:
            with opener.open(Request(PREVIEW_URL), timeout=12) as response:
                deployment = response.headers.get("X-Foundly-Scrapper-Deployment", "")
                if response.headers.get(REVISION_HEADER) == sha and re.fullmatch(
                    r"scrapper-[a-z0-9]+-kinmongsang\.vercel\.app", deployment
                ):
                    endpoint = f"https://{deployment}/api/metadata"
                    with opener.open(Request(endpoint), timeout=12) as pinned:
                        if pinned.headers.get(REVISION_HEADER) == sha:
                            return endpoint
        except (URLError, TimeoutError):
            pass
        if attempt < 24:
            sleep(6)
    pytest.fail(
        "Could not pin the deployed Preview URL to the exact candidate revision."
    )


def preview_metadata_request(
    url: object,
    provider: object,
    target: object,
    mode: object = "fetcher",
    access_token: object = None,
    client_id: object = None,
) -> MetadataResponse:
    sha = os.environ.get("GITHUB_SHA", "")
    token = os.environ.get("SCRAPPER_PREVIEW_API_TOKEN", "")
    if not re.fullmatch(r"[0-9a-f]{40}", sha) or not token:
        pytest.fail("Missing candidate revision or Preview credentials.")
    payload = {
        "url": url,
        "provider": provider,
        "target": target,
        "mode": mode,
    }
    if access_token is not None:
        payload["accessToken"] = access_token
    if client_id is not None:
        payload["clientId"] = client_id
    request = Request(
        _candidate_url(sha),
        data=json.dumps(payload).encode(),
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    opener = build_opener(_NoRedirects())
    for attempt in range(2):
        try:
            with opener.open(request, timeout=30) as response:
                if response.headers.get(REVISION_HEADER) != sha:
                    pytest.fail("Unexpected Preview revision; candidate changed.")
                upstream = response.headers.get("X-Foundly-Upstream-Status", "")
                reason = response.headers.get("X-Foundly-Upstream-Reason", "")
                obj = json.loads(response.read(2_000_000))
        except HTTPError as error:
            if attempt == 0 and error.code in (429, 503, 504):
                sleep(2)
                continue
            pytest.fail(_http_failure(error, sha))
        except (URLError, TimeoutError):
            if attempt == 0:
                sleep(2)
                continue
            pytest.fail("Network request to Preview did not complete.")
        except ValueError:
            pytest.fail("Preview returned an invalid JSON body.")
        if not isinstance(obj, dict):
            pytest.fail("Expected an object in the Preview response.")
        data = obj.get("provider_data")
        actual_provider = obj.get("provider")
        if not isinstance(data, dict) or not isinstance(actual_provider, str):
            pytest.fail("Missing provider or provider_data in the Preview response.")
        validate_provider_data(actual_provider, data)
        if obj.get("is_fallback") is True and _confirmed_external_limit(
            provider, target, upstream, reason
        ):
            if upstream == "429" and attempt == 0:
                sleep(2)
                continue
            pytest.skip(
                f"Upstream verification unavailable: {provider}/{target} ({upstream})."
            )
        return cast(MetadataResponse, obj)
    raise AssertionError("No result from Preview.")
