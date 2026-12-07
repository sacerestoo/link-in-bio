"""Distinguish observed public-provider restrictions from extraction regressions."""

from collections.abc import Sequence
from logging import LogRecord
from time import sleep

import pytest

from application.metadata_service import process_metadata_request
from contracts.errors import MetadataRequestError
from contracts.response import MetadataResponse
from sources.fetcher import FetchMode

_HTTP_RESTRICTIONS = {
    "linkedin": 429,
    "patreon": 403,
    "substack": 403,
    "threads": 429,
    "x": 403,
}
_PROVIDER_ERRORS = {
    ("instagram", "profile"): (403, "Instagram redirected the profile to sign-in."),
    ("twitch", "video"): (404, "The Twitch video was not found."),
}


def _restriction(
    provider: str, target: str, records: Sequence[LogRecord]
) -> int | None:
    http_status = _HTTP_RESTRICTIONS.get(provider)
    for record in records:
        if record.name != "application.metadata_service":
            continue
        if http_status is not None and record.getMessage() == (
            f"Metadata source returned status {http_status} for {provider}; "
            "returning fallback metadata."
        ):
            return http_status
        error = record.exc_info[1] if record.exc_info else None
        expected = _PROVIDER_ERRORS.get((provider, target))
        if isinstance(error, MetadataRequestError) and expected == (
            error.status,
            str(error),
        ):
            return error.status
    return None


def live_metadata(
    url: str,
    *,
    caplog: pytest.LogCaptureFixture,
    provider: str,
    target: str,
    mode: FetchMode = "fetcher",
    access_token: str | None = None,
    client_id: str | None = None,
) -> MetadataResponse:
    for attempt in range(2):
        start = len(caplog.records)
        result = process_metadata_request(
            url, provider, target, mode, access_token, client_id
        )
        if not result["is_fallback"]:
            return result
        status = _restriction(provider, target, caplog.records[start:])
        if status is None:
            return result
        if status == 429 and attempt == 0:
            sleep(1)
            continue
        pytest.skip(
            f"Upstream verification unavailable: {provider}/{target} ({status})."
        )
    raise AssertionError("Live metadata attempts did not return a result.")
