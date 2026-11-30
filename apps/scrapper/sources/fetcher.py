from collections.abc import Mapping
from typing import TypedDict

from scrapling.core._types import FollowRedirects
from scrapling.engines._browsers._types import (
    DataRequestParams,
    GetRequestParams,
    ImpersonateType,
)
from scrapling.engines.static import _SyncSessionLogic
from scrapling.engines.toolbelt.custom import Response
from scrapling.fetchers import Fetcher, FetcherSession

from contracts.settings import (
    ADAPTIVE_SELECTOR_CONFIG,
    MAX_REDIRECTS,
    REQUEST_TIMEOUT,
)
from contracts.source import FetchMode

# The object `with FetcherSession(...) as session` binds; it owns get and post.
PageSession = _SyncSessionLogic

Fetcher.configure(**ADAPTIVE_SELECTOR_CONFIG)


class FetchOptions(TypedDict):
    """Options accepted both by FetcherSession() and by Fetcher.get/post."""

    timeout: float
    retries: int
    max_redirects: int
    follow_redirects: FollowRedirects
    verify: bool
    impersonate: ImpersonateType
    stealthy_headers: bool
    selector_config: dict[str, bool]
    headers: dict[str, str]


FETCH_OPTIONS: FetchOptions = {
    "timeout": REQUEST_TIMEOUT,
    "retries": 1,
    "max_redirects": MAX_REDIRECTS,
    "follow_redirects": "safe",
    "verify": True,
    "impersonate": "chrome",
    "stealthy_headers": True,
    "selector_config": ADAPTIVE_SELECTOR_CONFIG,
    "headers": {"Accept": "text/html,application/xhtml+xml"},
}


def fetch_page(
    url: str,
    mode: FetchMode,
    headers: Mapping[str, str] | None = None,
    *,
    stealthy_headers: bool | None = None,
    timeout: float | None = None,
    session: PageSession | None = None,
) -> Response:
    request_options: GetRequestParams = {}
    if headers:
        request_options["headers"] = {**FETCH_OPTIONS["headers"], **headers}
    if stealthy_headers is not None:
        request_options["stealthy_headers"] = stealthy_headers
    if timeout is not None:
        request_options["timeout"] = timeout

    if mode == "session":
        if session is not None:
            return session.get(url, **request_options)
        with FetcherSession(**FETCH_OPTIONS) as fetcher_session:
            return fetcher_session.get(url, **request_options)

    fetcher_options: GetRequestParams = {**FETCH_OPTIONS, **request_options}
    return Fetcher.get(url, **fetcher_options)


def post_page(
    url: str,
    mode: FetchMode,
    json_body: Mapping[str, object],
    headers: Mapping[str, str] | None = None,
    *,
    session: PageSession | None = None,
) -> Response:
    request_options: DataRequestParams = {
        "json": dict(json_body),
        "headers": {
            **FETCH_OPTIONS["headers"],
            "Accept": "application/json",
            "Content-Type": "application/json",
            **(headers or {}),
        },
    }

    if mode == "session":
        if session is not None:
            return session.post(url, **request_options)
        with FetcherSession(**FETCH_OPTIONS) as fetcher_session:
            return fetcher_session.post(url, **request_options)

    fetcher_options: DataRequestParams = {**FETCH_OPTIONS, **request_options}
    return Fetcher.post(url, **fetcher_options)
