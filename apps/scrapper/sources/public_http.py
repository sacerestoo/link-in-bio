"""Verified direct HTTP transport for arbitrary public webpages and Ghost."""

from collections.abc import Mapping
from time import monotonic
from typing import cast
from urllib.parse import urljoin, urlsplit

from curl_cffi import CurlOpt
from curl_cffi.requests import Response as CurlResponse
from curl_cffi.requests import Session
from scrapling.engines.toolbelt.convertor import ResponseFactory
from scrapling.engines.toolbelt.custom import Response

from contracts.errors import MetadataRequestError
from contracts.settings import ADAPTIVE_SELECTOR_CONFIG, MAX_REDIRECTS, REQUEST_TIMEOUT
from contracts.source import FetchMode
from routing.url_safety import resolve_public_url

_REDIRECT_STATUSES = {301, 302, 303, 307, 308}
_DEFAULT_HEADERS = {
    "Accept": "text/html,application/xhtml+xml",
    "Referer": "https://www.google.com/",
}


def _connection_options(url: str, addresses: tuple[str, ...]) -> dict[CurlOpt, str]:
    # Explicitly disable proxying so the resolver override controls the destination.
    options: dict[CurlOpt, object] = {CurlOpt.PROXY: "", CurlOpt.FRESH_CONNECT: 1}
    if addresses:
        parts = urlsplit(url)
        port = 443 if parts.scheme == "https" else 80
        peers = ",".join(f"[{ip}]" if ":" in ip else ip for ip in addresses)
        options[CurlOpt.RESOLVE] = [f"{parts.hostname}:{port}:{peers}".encode("ascii")]
    # curl_cffi annotates every option as a string, but these options take a
    # long and an slist respectively in libcurl.
    return cast(dict[CurlOpt, str], options)


def fetch_public_page(
    url: str, mode: FetchMode, headers: Mapping[str, str] | None = None
) -> Response:
    # Both modes used a fresh one-shot session for these sources. Keep the
    # session alive across redirect hops to preserve cookies scoped by curl.
    del mode
    request_headers = {**_DEFAULT_HEADERS, **(headers or {})}
    deadline = monotonic() + REQUEST_TIMEOUT
    history: list[CurlResponse] = []
    with Session(trust_env=False) as session:
        for hop in range(MAX_REDIRECTS + 1):
            current_url, addresses = resolve_public_url(url)
            remaining = deadline - monotonic()
            if remaining <= 0:
                raise MetadataRequestError("The metadata source timed out.", 502)
            session.curl_options = _connection_options(current_url, addresses)
            response = session.get(
                current_url,
                headers=request_headers,
                impersonate="chrome",
                verify=True,
                allow_redirects=False,
                timeout=remaining,
            )
            location = response.headers.get("location")
            if response.status_code not in _REDIRECT_STATUSES or not location:
                response.history = history
                return ResponseFactory.from_http_request(
                    response, ADAPTIVE_SELECTOR_CONFIG, meta={"proxy": None}
                )
            if hop == MAX_REDIRECTS:
                break
            history.append(response)
            url = urljoin(current_url, location)
            old, new = urlsplit(current_url), urlsplit(url)
            if (old.scheme, old.hostname, old.port) != (
                new.scheme,
                new.hostname,
                new.port,
            ):
                request_headers = _DEFAULT_HEADERS
    raise MetadataRequestError("Too many metadata source redirects.", 502)
