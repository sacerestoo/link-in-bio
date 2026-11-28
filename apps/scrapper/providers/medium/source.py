import re
from dataclasses import dataclass
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from typing import Any
from urllib.parse import urlsplit, urlunsplit
from xml.etree import ElementTree

from contracts.response import ExtractedMetadata
from sources.fetcher import FetchMode, fetch_page

_CONTENT = "{http://purl.org/rss/1.0/modules/content/}encoded"
_CREATOR = "{http://purl.org/dc/elements/1.1/}creator"
_MEDIA_CONTENT = "{http://search.yahoo.com/mrss/}content"


@dataclass(frozen=True, slots=True)
class MediumFeedPage:
    feed_page: Any
    requested_url: str

    @property
    def status(self) -> int:
        return int(self.feed_page.status)

    @property
    def body(self) -> bytes:
        body = self.feed_page.body
        return body if isinstance(body, bytes) else str(body or "").encode()

    @property
    def headers(self):
        return self.feed_page.headers

    @property
    def url(self) -> str:
        return self.requested_url


class _TextParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.parts: list[str] = []
        self.image = ""

    def handle_data(self, data: str) -> None:
        self.parts.append(data)

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag == "img":
            self.image = dict(attrs).get("src") or self.image


def _clean_html(value: str) -> tuple[str, str]:
    parser = _TextParser()
    parser.feed(value)
    return " ".join(" ".join(parser.parts).split())[:2000], parser.image


def _canonical(value: str) -> str:
    parts = urlsplit(value.strip())
    return urlunsplit((parts.scheme, parts.netloc, parts.path.rstrip("/"), "", ""))


def _feed_url(url: str) -> str:
    parts = urlsplit(url)
    path = parts.path.strip("/").split("/")
    if (parts.hostname or "").casefold() in {"medium.com", "www.medium.com"}:
        # Authors and publications share the same public RSS endpoint shape.
        if path and path[0] == "@":
            feed_path = "/feed/" + "/".join(path[:1])
        elif path and path[0].startswith("@"):
            feed_path = "/feed/" + path[0]
        elif path:
            feed_path = f"/feed/{path[0]}"
        else:
            feed_path = "/feed"
        return urlunsplit((parts.scheme, parts.netloc, feed_path, "", ""))
    return urlunsplit((parts.scheme, parts.netloc, "/feed", "", ""))


def fetch_medium_feed(url: str, mode: FetchMode, headers=None) -> MediumFeedPage:
    feed_url = _feed_url(url)
    request_headers = {
        **(headers or {}),
        "Accept": "application/rss+xml, application/xml, text/xml;q=0.9",
    }
    feed_page = fetch_page(feed_url, mode, headers=request_headers)
    return MediumFeedPage(feed_page=feed_page, requested_url=url)


def _root(page: MediumFeedPage) -> ElementTree.Element:
    try:
        return ElementTree.fromstring(page.body)
    except (ElementTree.ParseError, TypeError, ValueError):
        return ElementTree.Element("rss")


def _channel(page: MediumFeedPage) -> ElementTree.Element:
    channel = _root(page).find("channel")
    return channel if channel is not None else ElementTree.Element("channel")


def _items(channel: ElementTree.Element) -> list[ElementTree.Element]:
    return channel.findall("item")


def _item_url(item: ElementTree.Element) -> str:
    return _canonical(
        item.findtext("link", default="").strip()
        or item.findtext("guid", default="").strip()
    )


def _matching_item(page: MediumFeedPage) -> ElementTree.Element | None:
    requested = _canonical(page.requested_url)
    for item in _items(_channel(page)):
        if requested == _item_url(item):
            return item
    requested_slug = urlsplit(requested).path.rsplit("/", 1)[-1]
    for item in _items(_channel(page)):
        candidate_slug = urlsplit(_item_url(item)).path.rsplit("/", 1)[-1]
        if requested_slug and requested_slug == candidate_slug:
            return item
    return None


def _date(value: str) -> str:
    try:
        return parsedate_to_datetime(value.strip()).isoformat()
    except (TypeError, ValueError, OverflowError):
        return value.strip()


def _readable_title(slug: str) -> str:
    title = re.sub(r"-[a-f0-9]{12}$", "", slug, flags=re.IGNORECASE)
    return " ".join(part.capitalize() for part in title.replace("_", "-").split("-"))


def _entry_data(item: ElementTree.Element) -> dict[str, object]:
    description = item.findtext("description", default="").strip()
    content = item.findtext(_CONTENT, default="").strip()
    summary, image = _clean_html(description or content)
    media = item.find(_MEDIA_CONTENT)
    if media is not None:
        image = media.attrib.get("url", image)
    published = _date(item.findtext("pubDate", default=""))
    tags = [
        category.text.strip()
        for category in item.findall("category")
        if category.text and category.text.strip()
    ]
    return {
        "title": _clean_html(item.findtext("title", default=""))[0],
        "url": _item_url(item),
        "published_at": published,
        "author_name": (
            item.findtext(_CREATOR, default="") or item.findtext("author", default="")
        ).strip(),
        "summary": summary,
        "image_url": image,
        "tags": tags,
    }


def _channel_data(page: MediumFeedPage) -> dict[str, object]:
    channel = _channel(page)
    title = channel.findtext("title", default="").strip()
    description, description_image = _clean_html(
        channel.findtext("description", default="").strip()
    )
    image = channel.findtext("image/url", default="").strip() or description_image
    link = channel.findtext("link", default="").strip()
    atom_link = channel.find("{http://www.w3.org/2005/Atom}link")
    if atom_link is not None and atom_link.attrib.get("rel") == "alternate":
        link = atom_link.attrib.get("href", link)
    return {
        "title": title,
        "description": description,
        "url": _canonical(link) if link else "",
        "image_url": image,
        "item_count": len(_items(channel)),
        "items": [_entry_data(item) for item in _items(channel)[:30]],
    }


def extract_metadata(
    page: MediumFeedPage,
    requested_url: str,
    final_url: str,
    provider: str,
) -> ExtractedMetadata:
    channel = _channel_data(page)
    item = _matching_item(page)
    article = _entry_data(item) if item is not None else {}
    is_article = len(urlsplit(requested_url).path.strip("/").split("/")) > 1
    if is_article:
        slug = urlsplit(requested_url).path.rsplit("/", 1)[-1]
        title = str(article.get("title") or _readable_title(slug))
        description = str(article.get("summary") or "")
        image_url = str(article.get("image_url") or "")
        canonical_url = str(article.get("url") or requested_url)
    else:
        title = str(channel["title"])
        description = str(channel["description"])
        image_url = str(channel["image_url"])
        canonical_url = str(channel["url"])
    return {
        "requested_url": requested_url,
        "final_url": final_url,
        "provider": provider,
        "http_status": page.status,
        "title": title[:500],
        "description": description[:2000],
        "image_url": image_url,
        "site_name": str(channel["title"]),
        "type": "article" if is_article else "website",
        "canonical_url": canonical_url or final_url,
        "favicon_url": "",
    }


def extract_author_data(
    page: MediumFeedPage, metadata: ExtractedMetadata
) -> dict[str, object]:
    channel = _channel_data(page)
    path = urlsplit(metadata["requested_url"]).path.strip("/")
    handle = path.removeprefix("@").split("/", 1)[0]
    channel_title = str(channel["title"])
    display_name = re.sub(r"^Stories by | on Medium$", "", channel_title)
    return {
        "handle": handle,
        "display_name": display_name or handle,
        "author_url": metadata["requested_url"],
        "description": channel["description"],
        "feed_url": page.feed_page.url,
        "story_count": channel["item_count"],
        "stories": channel["items"],
    }


def extract_publication_data(
    page: MediumFeedPage, metadata: ExtractedMetadata
) -> dict[str, object]:
    channel = _channel_data(page)
    return {
        "publication_name": channel["title"],
        "publication_url": channel["url"] or metadata["canonical_url"],
        "publication_description": channel["description"],
        "publication_image_url": channel["image_url"],
        "feed_url": page.feed_page.url,
        "item_count": channel["item_count"],
        "items": channel["items"],
    }


def extract_article_data(
    page: MediumFeedPage, metadata: ExtractedMetadata
) -> dict[str, object]:
    item = _matching_item(page)
    article = _entry_data(item) if item is not None else {}
    path = urlsplit(metadata["requested_url"]).path.strip("/")
    slug = path.rsplit("/", 1)[-1]
    channel = _channel_data(page)
    return {
        "slug": slug,
        "title": article.get("title") or metadata["title"] or _readable_title(slug),
        "permalink": article.get("url") or metadata["requested_url"],
        "published_at": article.get("published_at", ""),
        "author_name": article.get("author_name", ""),
        "summary": article.get("summary", "") or metadata["description"],
        "image_url": article.get("image_url", "") or metadata["image_url"],
        "tags": article.get("tags", []),
        "publication_name": channel["title"],
        "feed_url": page.feed_page.url,
    }
