import json
import logging
import re
from dataclasses import dataclass
from html.parser import HTMLParser
from typing import Any
from urllib.parse import quote, urlencode, urljoin, urlsplit
from xml.etree import ElementTree

from contracts.response import ExtractedMetadata
from sources.fetcher import FetchMode, fetch_page
from sources.html_metadata import extract_metadata as extract_html_metadata

logger = logging.getLogger(__name__)
_MAX_API_BYTES = 1_000_000


@dataclass(frozen=True, slots=True)
class GhostPage:
    html_page: Any
    api_payload: dict[str, object] | None = None
    api_resource_type: str = ""

    @property
    def status(self) -> int:
        return int(self.html_page.status)

    @property
    def body(self) -> bytes:
        body = self.html_page.body
        return body if isinstance(body, bytes) else str(body or "").encode()

    @property
    def headers(self):
        return self.html_page.headers

    @property
    def url(self) -> str:
        return str(self.html_page.url)


class _HtmlSignalsParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.generator = ""
        self.rss_url = ""
        self.meta: dict[str, str] = {}

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = {key.casefold(): value or "" for key, value in attrs}
        if tag == "meta":
            name = values.get("name", "").casefold()
            content = values.get("content", "").strip()
            if name and content:
                self.meta.setdefault(name, content)
            if name == "generator":
                self.generator = content
        if tag == "link":
            rel = set(values.get("rel", "").casefold().split())
            media_type = values.get("type", "").casefold()
            href = values.get("href", "").strip()
            if (
                "alternate" in rel
                and href
                and ("rss" in media_type or "atom+xml" in media_type)
            ):
                self.rss_url = href


class _JsonLdParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self._active = False
        self._parts: list[str] = []
        self.scripts: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if (
            tag == "script"
            and dict(attrs).get("type", "").casefold() == "application/ld+json"
        ):
            self._active = True
            self._parts = []

    def handle_endtag(self, tag: str) -> None:
        if tag == "script" and self._active:
            self.scripts.append("".join(self._parts))
            self._active = False

    def handle_data(self, data: str) -> None:
        if self._active:
            self._parts.append(data)


class _TextParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.parts: list[str] = []

    def handle_data(self, data: str) -> None:
        self.parts.append(data)


def _html_page(page: Any) -> Any:
    return page.html_page if isinstance(page, GhostPage) else page


def _body_text(page: Any) -> str:
    html_page = _html_page(page)
    body = getattr(html_page, "body", b"") or b""
    return (
        body.decode("utf-8", errors="replace") if isinstance(body, bytes) else str(body)
    )


def _signals(page: Any) -> _HtmlSignalsParser:
    parser = _HtmlSignalsParser()
    parser.feed(_body_text(page))
    return parser


def _json_entities(page: Any) -> list[dict[str, object]]:
    parser = _JsonLdParser()
    parser.feed(_body_text(page))
    entities: list[dict[str, object]] = []
    for script in parser.scripts:
        try:
            value = json.loads(script)
        except json.JSONDecodeError:
            continue
        values = value if isinstance(value, list) else [value]
        for item in values:
            if isinstance(item, dict):
                graph = item.get("@graph")
                if isinstance(graph, list):
                    entities.extend(entry for entry in graph if isinstance(entry, dict))
                entities.append(item)
    return entities


def _mapping(value: object) -> dict[str, object]:
    return value if isinstance(value, dict) else {}


def _string(value: object) -> str:
    return value.strip() if isinstance(value, str) else ""


def _plain_text(value: object, limit: int = 2000) -> str:
    if not isinstance(value, str):
        return ""
    parser = _TextParser()
    parser.feed(value)
    return " ".join(" ".join(parser.parts).split())[:limit]


def _entity(page: Any, *, post: bool) -> dict[str, object]:
    entities = _json_entities(page)
    post_types = {"Article", "BlogPosting", "NewsArticle"}
    if post:
        return next(
            (
                entity
                for entity in entities
                if set(
                    entity.get("@type", [])
                    if isinstance(entity.get("@type"), list)
                    else [entity.get("@type")]
                )
                & post_types
            ),
            {},
        )
    return next(
        (
            entity
            for entity in entities
            if set(
                entity.get("@type", [])
                if isinstance(entity.get("@type"), list)
                else [entity.get("@type")]
            )
            & {"WebSite", "Organization", "Blog"}
        ),
        entities[0] if entities else {},
    )


def _has_jsonld_type(page: Any, expected: set[str]) -> bool:
    for entity in _json_entities(page):
        value = entity.get("@type")
        values = value if isinstance(value, list) else [value]
        if any(isinstance(item, str) and item in expected for item in values):
            return True
    return False


def _image(value: object) -> str:
    if isinstance(value, list):
        value = value[0] if value else ""
    if isinstance(value, dict):
        value = value.get("url") or value.get("contentUrl")
    return _string(value)


def _api_key(page: Any) -> str:
    signals = _signals(page)
    for name in ("ghost-api-key", "ghost-content-api-key", "content-api-key"):
        key = signals.meta.get(name, "")
        if re.fullmatch(r"[a-fA-F0-9]{26}", key):
            return key
    text = _body_text(page)
    patterns = (
        r"(?i)[\"']?(?:ghostContentApiKey|contentApiKey|content_api_key)[\"']?\s*[:=]\s*[\"']([a-f0-9]{26})[\"']",
        r"(?i)/ghost/api/content/[^\"'\s]*[?&]key=([a-f0-9]{26})",
    )
    for pattern in patterns:
        match = re.search(pattern, text)
        if match:
            return match.group(1)
    return ""


def _api_url(page: Any, key: str) -> tuple[str, str]:
    parsed = urlsplit(str(getattr(page, "url", "")))
    origin = f"{parsed.scheme}://{parsed.netloc}"
    slug = parsed.path.strip("/").split("/")[-1] if parsed.path.strip("/") else ""
    if slug:
        endpoint = f"{origin}/ghost/api/content/posts/slug/{quote(slug, safe='')}/"
        query = urlencode({"key": key, "include": "authors,tags"})
        return f"{endpoint}?{query}", "post"
    endpoint = f"{origin}/ghost/api/content/settings/"
    return f"{endpoint}?{urlencode({'key': key})}", "publication"


def fetch_ghost_page(url: str, mode: FetchMode, headers=None):
    html_page = fetch_page(url, mode, headers=headers)
    if not 200 <= html_page.status < 300:
        return html_page
    key = _api_key(html_page)
    if not key:
        return html_page
    api_url, resource_type = _api_url(html_page, key)
    try:
        response = fetch_page(
            api_url,
            mode,
            headers={**(headers or {}), "Accept": "application/json"},
        )
        body = response.body or b""
        if not 200 <= response.status < 300 or len(body) > _MAX_API_BYTES:
            return GhostPage(html_page=html_page)
        payload = json.loads(body)
        if not isinstance(payload, dict):
            return GhostPage(html_page=html_page)
        return GhostPage(html_page, payload, resource_type)
    except Exception as error:
        logger.info("Ghost Content API request failed: %s", error)
        return GhostPage(html_page=html_page)


def _rss_is_ghost(
    page: Any, requested_url: str, final_url: str, mode: FetchMode
) -> bool:
    body = _body_text(page).casefold()
    if (
        "ghost.org" not in body
        and "/ghost/api/" not in body
        and "storage.ghost.io" not in body
    ):
        return False
    href = _signals(page).rss_url
    if not href:
        return False
    feed_url = urljoin(final_url or requested_url, href)
    try:
        feed = fetch_page(
            feed_url,
            mode,
            headers={"Accept": "application/rss+xml, application/xml, text/xml;q=0.9"},
        )
        if not 200 <= feed.status < 300:
            return False
        root = ElementTree.fromstring(feed.body or b"")
    except Exception:
        return False
    generator = root.findtext("channel/generator", default="")
    return "ghost" in generator.casefold()


def _is_ghost_page(
    page: Any, requested_url: str, final_url: str, mode: FetchMode
) -> bool:
    generator = _signals(page).generator
    if "ghost" in generator.casefold():
        return True
    return _rss_is_ghost(page, requested_url, final_url, mode)


def _post_target(page: Any, final_url: str) -> bool:
    if _entity(page, post=True):
        return True
    if _has_jsonld_type(page, {"WebSite", "Organization", "Blog"}):
        return False
    return urlsplit(final_url).path.strip("/") != ""


def resolve_ghost_provider_target(
    page: Any,
    requested_url: str,
    final_url: str,
    mode: str,
) -> tuple[str, str] | None:
    if not _is_ghost_page(page, requested_url, final_url, mode):
        return None
    return "ghost", "post" if _post_target(page, final_url) else "publication"


def _api_entry(page: Any, resource_type: str) -> dict[str, object]:
    if not isinstance(page, GhostPage) or not page.api_payload:
        return {}
    values = page.api_payload.get("posts") if resource_type == "post" else None
    if values is None:
        values = page.api_payload.get("settings")
    if isinstance(values, list):
        if resource_type == "post":
            return _mapping(values[0]) if values else {}
        return {
            _string(_mapping(value).get("key")): _mapping(value).get("value")
            for value in values
            if _string(_mapping(value).get("key"))
        }
    return _mapping(values)


def _post_data(page: Any, metadata: ExtractedMetadata) -> dict[str, object]:
    entity = _entity(page, post=True)
    api = _api_entry(page, "post")
    path = urlsplit(metadata["final_url"]).path.strip("/")
    slug = _string(api.get("slug")) or (path.rsplit("/", 1)[-1] if path else "")
    authors = api.get("authors")
    if isinstance(authors, list):
        author_list = [item for item in authors if isinstance(item, dict)]
    else:
        author = _mapping(entity.get("author"))
        author_list = [author] if author else []
    author = author_list[0] if author_list else _mapping(entity.get("author"))
    publisher = _mapping(entity.get("publisher"))
    headline = (
        _string(api.get("title"))
        or _string(entity.get("headline"))
        or _string(entity.get("name"))
    )
    description = (
        _string(api.get("custom_excerpt"))
        or _string(api.get("excerpt"))
        or _string(entity.get("description"))
    )
    published = _string(api.get("published_at")) or _string(entity.get("datePublished"))
    updated = _string(api.get("updated_at")) or _string(entity.get("dateModified"))
    image = (
        _image(api.get("feature_image"))
        or _image(entity.get("image"))
        or metadata["image_url"]
    )
    content = _string(api.get("html"))
    return {
        "post_slug": slug,
        "title": headline or metadata["title"],
        "excerpt": _plain_text(description) or metadata["description"],
        "canonical_url": _string(api.get("url"))
        or _string(entity.get("url"))
        or metadata["canonical_url"],
        "published_at": published,
        "updated_at": updated,
        "author_name": _string(author.get("name")),
        "author_url": _string(author.get("url")),
        "authors": [
            {"name": _string(item.get("name")), "url": _string(item.get("url"))}
            for item in author_list
        ],
        "publisher_name": _string(publisher.get("name")),
        "feature_image_url": image,
        "tags": [
            _string(tag.get("name"))
            for tag in api.get("tags", [])
            if isinstance(tag, dict) and _string(tag.get("name"))
        ]
        if isinstance(api.get("tags"), list)
        else [],
        "reading_time_minutes": api.get("reading_time"),
        "content_html": content[:30_000],
        "content_api_used": bool(isinstance(page, GhostPage) and page.api_payload),
        "rss_url": urljoin(metadata["final_url"], "/rss/"),
    }


def extract_post_metadata(
    page: Any, requested_url: str, final_url: str, provider: str
) -> ExtractedMetadata:
    metadata = extract_html_metadata(
        _html_page(page), requested_url, final_url, provider
    )
    entity = _entity(page, post=True)
    api = _api_entry(page, "post")
    title = (
        _string(api.get("title"))
        or _string(entity.get("headline"))
        or _string(entity.get("name"))
    )
    description = (
        _string(api.get("custom_excerpt"))
        or _string(api.get("excerpt"))
        or _string(entity.get("description"))
    )
    canonical = _string(api.get("url")) or _string(entity.get("url"))
    image = _image(api.get("feature_image")) or _image(entity.get("image"))
    if title:
        metadata["title"] = title[:500]
    if description:
        metadata["description"] = _plain_text(description)
    if canonical:
        metadata["canonical_url"] = canonical
    if image:
        metadata["image_url"] = image
    if entity:
        metadata["type"] = "article"
    return metadata


def extract_publication_metadata(
    page: Any, requested_url: str, final_url: str, provider: str
) -> ExtractedMetadata:
    metadata = extract_html_metadata(
        _html_page(page), requested_url, final_url, provider
    )
    entity = _entity(page, post=False)
    api = _api_entry(page, "publication")
    title = _string(api.get("title")) or _string(entity.get("name"))
    description = _string(api.get("description")) or _string(entity.get("description"))
    canonical = _string(api.get("url")) or _string(entity.get("url"))
    image = _image(api.get("cover_image")) or _image(entity.get("image"))
    if title:
        metadata["title"] = title[:500]
    if description:
        metadata["description"] = _plain_text(description)
    if canonical:
        metadata["canonical_url"] = canonical
    if image:
        metadata["image_url"] = image
    return metadata


def extract_post_data(page: Any, metadata: ExtractedMetadata) -> dict[str, object]:
    return _post_data(page, metadata)


def extract_publication_data(
    page: Any, metadata: ExtractedMetadata
) -> dict[str, object]:
    entity = _entity(page, post=False)
    api = _api_entry(page, "publication")
    logo = _image(api.get("logo")) or _image(entity.get("logo"))
    cover = (
        _image(api.get("cover_image"))
        or _image(entity.get("image"))
        or metadata["image_url"]
    )
    return {
        "publication_name": _string(api.get("title"))
        or _string(entity.get("name"))
        or metadata["title"],
        "publication_description": _plain_text(
            _string(api.get("description")) or _string(entity.get("description"))
        )
        or metadata["description"],
        "publication_url": _string(api.get("url"))
        or _string(entity.get("url"))
        or metadata["canonical_url"],
        "logo_url": logo,
        "cover_image_url": cover,
        "favicon_url": metadata["favicon_url"],
        "generator": _signals(page).generator,
        "rss_url": urljoin(metadata["final_url"], "/rss/"),
        "content_api_used": bool(isinstance(page, GhostPage) and page.api_payload),
    }
