import json
from dataclasses import dataclass
from html.parser import HTMLParser
from urllib.parse import urlencode, urlsplit

from contracts.errors import MetadataRequestError
from contracts.response import ExtractedMetadata
from sources.fetcher import FetchMode, fetch_page

_OEMBED_URL = "https://www.reddit.com/oembed"
_OEMBED_MAX_BYTES = 100_000


@dataclass(frozen=True, slots=True)
class RedditPage:
    payload: dict[str, object]
    status: int
    url: str
    body: bytes
    headers: dict[str, str]


class _EmbedParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self._anchor: dict[str, str] | None = None
        self._parts: list[str] = []
        self.anchors: list[dict[str, str]] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag == "a":
            self._anchor = {key: value or "" for key, value in attrs}
            self._parts = []

    def handle_data(self, data: str) -> None:
        if self._anchor is not None:
            self._parts.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag == "a" and self._anchor is not None:
            self.anchors.append(
                {
                    "url": self._anchor.get("href", ""),
                    "text": " ".join(" ".join(self._parts).split()),
                }
            )
            self._anchor = None
            self._parts = []


def fetch_reddit_page(url: str, mode: FetchMode, headers=None) -> RedditPage:
    hostname = (urlsplit(url).hostname or "").casefold().rstrip(".")
    if hostname != "reddit.com" and not hostname.endswith(".reddit.com"):
        raise MetadataRequestError("Reddit oEmbed only accepts Reddit URLs.")
    response = fetch_page(
        f"{_OEMBED_URL}?{urlencode({'url': url})}",
        mode,
        headers={**(headers or {}), "Accept": "application/json"},
    )
    body = response.body or b""
    if not 200 <= response.status < 300 or len(body) > _OEMBED_MAX_BYTES:
        raise MetadataRequestError("Reddit oEmbed did not return usable data.", 502)
    try:
        payload = json.loads(body)
    except (json.JSONDecodeError, TypeError):
        raise MetadataRequestError(
            "Reddit oEmbed returned invalid JSON.", 502
        ) from None
    if not isinstance(payload, dict) or not payload.get("html"):
        raise MetadataRequestError("Reddit oEmbed returned an unexpected payload.", 502)
    return RedditPage(
        payload=payload,
        status=response.status,
        url=url,
        body=body,
        headers={"content-type": "application/json"},
    )


def _anchors(page: RedditPage) -> list[dict[str, str]]:
    parser = _EmbedParser()
    parser.feed(str(page.payload.get("html", "")))
    return parser.anchors


def _post_info(page: RedditPage) -> dict[str, str]:
    url = urlsplit(page.url)
    parts = [part for part in url.path.split("/") if part]
    subreddit = parts[1] if len(parts) > 1 and parts[0] == "r" else ""
    post_id = ""
    if len(parts) > 3 and parts[0] == "r" and parts[2] == "comments":
        post_id = parts[3]
    anchors = _anchors(page)
    post_anchor = next(
        (item for item in anchors if "/comments/" in item["url"]),
        anchors[0] if anchors else {},
    )
    author_name = str(page.payload.get("author_name", ""))
    author_url = str(page.payload.get("author_url", ""))
    if not author_url:
        author = next((item for item in anchors if "/user/" in item["url"]), {})
        author_url = author.get("url", "")
    if not author_name:
        author_name = next(
            (item["text"] for item in anchors if item["url"] == author_url), ""
        )
    return {
        "subreddit": subreddit,
        "post_id": post_id,
        "title": str(page.payload.get("title", "")) or post_anchor.get("text", ""),
        "permalink": post_anchor.get("url", "") or page.url,
        "author_name": author_name,
        "author_url": author_url,
    }


def extract_metadata(
    page: RedditPage,
    requested_url: str,
    final_url: str,
    provider: str,
) -> ExtractedMetadata:
    post = _post_info(page)
    return {
        "requested_url": requested_url,
        "final_url": final_url,
        "provider": provider,
        "http_status": page.status,
        "title": post["title"][:500],
        "description": post["author_name"][:2000],
        "image_url": str(page.payload.get("thumbnail_url", "")),
        "site_name": str(page.payload.get("provider_name", "Reddit")),
        "type": str(page.payload.get("type", "rich")),
        "canonical_url": post["permalink"],
        "favicon_url": "https://www.redditstatic.com/desktop2x/img/favicon/apple-icon-57x57.png",
    }


def extract_post_data(
    page: RedditPage, metadata: ExtractedMetadata
) -> dict[str, object]:
    data: dict[str, object] = {
        **_post_info(page),
        "embed_html": str(page.payload.get("html") or ""),
        "thumbnail_url": str(page.payload.get("thumbnail_url") or ""),
    }
    for field in ("width", "height"):
        value = page.payload.get(field)
        if type(value) is int and value > 0:
            data[field] = value
    return data
