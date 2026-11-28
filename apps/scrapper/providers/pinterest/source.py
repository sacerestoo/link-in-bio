import json
import logging
from dataclasses import dataclass
from html.parser import HTMLParser
from urllib.parse import urlencode, urlsplit, urlunsplit

from contracts.errors import MetadataRequestError
from contracts.response import ExtractedMetadata
from sources.fetcher import FetchMode, fetch_page

logger = logging.getLogger(__name__)
_OEMBED_URL = "https://www.pinterest.com/oembed.json"
_OEMBED_MAX_BYTES = 100_000


@dataclass(frozen=True, slots=True)
class PinterestPage:
    payload: dict[str, object]
    status: int
    url: str
    body: bytes
    headers: dict[str, str]


class _EmbedParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.parts: list[str] = []

    def handle_data(self, data: str) -> None:
        self.parts.append(data)


def _is_pinterest_host(host: str) -> bool:
    normalized = host.casefold().rstrip(".")
    return (
        normalized == "pin.it"
        or normalized == "pinterest.com"
        or normalized.endswith(".pinterest.com")
    )


def _canonical_url(url: str) -> str:
    parts = urlsplit(url)
    path_parts = [part for part in parts.path.split("/") if part]
    if len(path_parts) >= 2 and path_parts[0] == "pin":
        pin_id = path_parts[1].split("--")[-1]
        return urlunsplit((parts.scheme, parts.netloc, f"/pin/{pin_id}/", "", ""))
    return urlunsplit((parts.scheme, parts.netloc, parts.path, "", ""))


def fetch_pinterest_page(url: str, mode: FetchMode, headers=None) -> PinterestPage:
    host = (urlsplit(url).hostname or "").casefold()
    if not _is_pinterest_host(host):
        raise MetadataRequestError("Pinterest oEmbed only accepts Pinterest URLs.")

    resolved_url = url
    if host == "pin.it":
        resolved = fetch_page(url, mode, headers=headers)
        if not 200 <= resolved.status < 300:
            raise MetadataRequestError(
                "The Pinterest short link could not be resolved.", 502
            )
        resolved_url = str(getattr(resolved, "url", "") or "")
        if not _is_pinterest_host(urlsplit(resolved_url).hostname or ""):
            raise MetadataRequestError("The Pinterest short link left Pinterest.")

    canonical_url = _canonical_url(resolved_url)
    query = urlencode({"url": canonical_url})
    response = fetch_page(
        f"{_OEMBED_URL}?{query}",
        mode,
        headers={**(headers or {}), "Accept": "application/json"},
    )
    body = response.body or b""
    if not 200 <= response.status < 300 or len(body) > _OEMBED_MAX_BYTES:
        raise MetadataRequestError("Pinterest oEmbed did not return usable data.", 502)
    try:
        payload = json.loads(body)
    except (json.JSONDecodeError, TypeError):
        raise MetadataRequestError(
            "Pinterest oEmbed returned invalid JSON.", 502
        ) from None
    if not isinstance(payload, dict) or payload.get("provider_name") != "Pinterest":
        raise MetadataRequestError(
            "Pinterest oEmbed returned an unexpected payload.", 502
        )
    return PinterestPage(
        payload=payload,
        status=response.status,
        url=canonical_url,
        body=body,
        headers={"content-type": "application/json"},
    )


def _string(value: object) -> str:
    return value.strip() if isinstance(value, str) else ""


def _plain_text(value: str) -> str:
    parser = _EmbedParser()
    parser.feed(value)
    return " ".join(" ".join(parser.parts).split())


def extract_metadata(
    page: PinterestPage,
    requested_url: str,
    final_url: str,
    provider: str,
) -> ExtractedMetadata:
    payload = page.payload
    title = _string(payload.get("title")) or _string(payload.get("author_name"))
    description = _plain_text(_string(payload.get("description")))
    return {
        "requested_url": requested_url,
        "final_url": final_url,
        "provider": provider,
        "http_status": page.status,
        "title": title[:500],
        "description": description[:2000],
        "image_url": _string(payload.get("thumbnail_url")),
        "site_name": _string(payload.get("provider_name")) or "Pinterest",
        "type": _string(payload.get("type")),
        "canonical_url": page.url,
        "favicon_url": "https://www.pinterest.com/favicon.ico",
    }


def extract_provider_data(
    page: PinterestPage,
    metadata: ExtractedMetadata,
) -> dict[str, object]:
    payload = page.payload
    path_parts = [part for part in urlsplit(page.url).path.split("/") if part]
    pin_id = ""
    if len(path_parts) >= 2 and path_parts[0] == "pin":
        pin_id = path_parts[1].split("--")[-1]
    html = _string(payload.get("html"))
    embed_text = _plain_text(html)
    return {
        "resolved_url": page.url,
        "resource_type": _string(payload.get("type")),
        "title": _string(payload.get("title")),
        "description": _plain_text(_string(payload.get("description"))),
        "author_name": _string(payload.get("author_name")),
        "author_url": _string(payload.get("author_url")),
        "thumbnail_url": _string(payload.get("thumbnail_url")),
        "width": payload.get("width"),
        "height": payload.get("height"),
        "pin_id": pin_id,
        "embed_text": embed_text,
    }
