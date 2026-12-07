import html
import json
import re
from urllib.parse import quote, urlsplit

from contracts.response import ExtractedMetadata
from contracts.source import FetchedPage, MetadataSource
from sources.fetcher import FetchMode, fetch_page


def _creator_handle(url: str) -> str:
    parts = [part for part in urlsplit(url).path.split("/") if part]
    return parts[0] if parts else ""


def _note_id(url: str) -> str:
    parts = [part for part in urlsplit(url).path.split("/") if part]
    try:
        return parts[parts.index("n") + 1]
    except (ValueError, IndexError):
        return ""


def fetch_creator(url: str, mode: FetchMode, **kwargs):
    handle = quote(_creator_handle(url), safe="")
    endpoint = f"https://note.com/api/v2/creators/info?urlName={handle}"
    return fetch_page(endpoint, mode, **kwargs)


def fetch_post(url: str, mode: FetchMode, **kwargs):
    note_id = quote(_note_id(url), safe="")
    return fetch_page(f"https://note.com/api/v3/notes/{note_id}", mode, **kwargs)


def _payload(page) -> dict[str, object]:
    value = json.loads((page.body or b"{}").decode("utf-8", "replace"))
    if not isinstance(value, dict):
        raise ValueError("note returned an unexpected JSON payload.")
    data = value.get("data")
    if not isinstance(data, dict):
        raise ValueError("note returned JSON without a data object.")
    return data


def _plain_text(value: object, limit: int = 2000) -> str:
    if not isinstance(value, str):
        return ""
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", value)).split())[:limit]


def extract_creator_metadata(
    page: FetchedPage, requested_url: str, final_url: str, provider: str
) -> ExtractedMetadata:
    data = _payload(page)
    canonical = (
        f"https://note.com/{data.get('urlname') or _creator_handle(requested_url)}"
    )
    return {
        "requested_url": requested_url,
        "final_url": canonical,
        "provider": provider,
        "http_status": page.status,
        "title": str(data.get("nickname") or ""),
        "description": str(data.get("profile") or ""),
        "image_url": str(data.get("profileImageUrl") or ""),
        "site_name": "note",
        "type": "profile",
        "canonical_url": canonical,
        "favicon_url": "https://note.com/favicon.ico",
    }


def extract_creator_data(page, metadata: ExtractedMetadata) -> dict[str, object]:
    data = _payload(page)
    external_links = data.get("externalLinks")
    external_links = external_links if isinstance(external_links, list) else []
    creator_id = data.get("id")
    return {
        "creator_id": str(creator_id)
        if isinstance(creator_id, (str, int)) and not isinstance(creator_id, bool)
        else None,
        "username": data.get("urlname", ""),
        "display_name": data.get("nickname", ""),
        "bio": data.get("profile", ""),
        "profile_image_url": data.get("profileImageUrl", ""),
        "header_image_url": data.get("headerImageUrl", ""),
        "article_count": data.get("noteCount", 0),
        "follower_count": data.get("followerCount", 0),
        "following_count": data.get("followingCount", 0),
        "external_links": [
            str(item.get("url") or item.get("text") or "")
            if isinstance(item, dict)
            else str(item)
            for item in external_links
        ],
        "is_official": bool(data.get("isOfficial", False)),
    }


def extract_post_metadata(
    page: FetchedPage, requested_url: str, final_url: str, provider: str
) -> ExtractedMetadata:
    data = _payload(page)
    user = data.get("user")
    user = user if isinstance(user, dict) else {}
    canonical = f"https://note.com/{user.get('urlname') or ''}/n/{data.get('key') or _note_id(requested_url)}"
    excerpt = str(data.get("description") or _plain_text(data.get("body")))
    return {
        "requested_url": requested_url,
        "final_url": canonical,
        "provider": provider,
        "http_status": page.status,
        "title": str(data.get("name") or ""),
        "description": excerpt[:2000],
        "image_url": str(data.get("eyecatch") or ""),
        "site_name": "note",
        "type": "article",
        "canonical_url": canonical,
        "favicon_url": "https://note.com/favicon.ico",
    }


def extract_post_data(page, metadata: ExtractedMetadata) -> dict[str, object]:
    data = _payload(page)
    user = data.get("user")
    user = user if isinstance(user, dict) else {}
    return {
        "note_id": data.get("key", ""),
        "slug": data.get("slug", ""),
        "title": data.get("name", ""),
        "author_name": user.get("nickname", ""),
        "author_username": user.get("urlname", ""),
        "published_at": data.get("created_at", ""),
        "description": data.get("description") or _plain_text(data.get("body")),
        "image_url": data.get("eyecatch", ""),
        "comment_count": data.get("comment_count", 0),
        "is_published": bool(data.get("is_published", False)),
    }


CREATOR_SOURCE = MetadataSource(
    fetch=fetch_creator,
    accepted_content_types=("application/json",),
    extract_metadata=extract_creator_metadata,
    extract_provider_data=extract_creator_data,
)
POST_SOURCE = MetadataSource(
    fetch=fetch_post,
    accepted_content_types=("application/json",),
    extract_metadata=extract_post_metadata,
    extract_provider_data=extract_post_data,
)
