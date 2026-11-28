import json
from collections.abc import Mapping

from contracts.response import ExtractedMetadata
from contracts.source import MetadataSource


def _json_ld(page) -> list[dict[str, object]]:
    records: list[dict[str, object]] = []
    for node in page.css('script[type="application/ld+json"]'):
        try:
            value = json.loads(node.text or "")
        except (TypeError, ValueError):
            continue
        values = value if isinstance(value, list) else [value]
        for record in values:
            if not isinstance(record, dict):
                continue
            graph = record.get("@graph")
            if isinstance(graph, list):
                records.extend(item for item in graph if isinstance(item, dict))
            records.append(record)
    return records


def _schema(page, schema_type: str) -> Mapping[str, object]:
    return next(
        (record for record in _json_ld(page) if record.get("@type") == schema_type),
        {},
    )


def _image_url(value: object) -> str:
    if isinstance(value, str):
        return value
    if isinstance(value, dict):
        url = value.get("url") or value.get("contentUrl")
        return str(url) if isinstance(url, str) else ""
    if isinstance(value, list):
        return next((url for item in value if (url := _image_url(item))), "")
    return ""


def extract_profile_data(
    page: object, metadata: ExtractedMetadata
) -> dict[str, object]:
    profile_page = _schema(page, "ProfilePage")
    person = profile_page.get("mainEntity")
    person = person if isinstance(person, dict) else {}
    username = str(person.get("alternateName") or "")
    profile_url = str(person.get("url") or metadata.get("canonical_url") or "")
    if not username and profile_url:
        username = profile_url.rstrip("/").rsplit("/", 1)[-1].removeprefix("@")
    return {
        "username": username,
        "display_name": person.get("name") or metadata.get("title") or "",
        "bio": person.get("description") or metadata.get("description") or "",
        "profile_image_url": _image_url(person.get("image"))
        or metadata.get("image_url", ""),
        "profile_url": profile_url,
        "social_links": person.get("sameAs") or [],
    }


def extract_publication_data(
    page: object, metadata: ExtractedMetadata
) -> dict[str, object]:
    record = _schema(page, "Blog")
    publisher = record.get("publisher")
    publisher = publisher if isinstance(publisher, dict) else {}
    image = _image_url(record.get("image")) or _image_url(publisher.get("logo"))
    return {
        "publication_name": record.get("name") or metadata.get("title") or "",
        "description": record.get("description") or metadata.get("description") or "",
        "publication_url": record.get("url") or metadata.get("canonical_url") or "",
        "logo_url": image or metadata.get("image_url", ""),
        "owner_name": publisher.get("name") or "",
    }


def extract_post_data(page: object, metadata: ExtractedMetadata) -> dict[str, object]:
    record = _schema(page, "BlogPosting")
    author = record.get("author")
    author = author if isinstance(author, dict) else {}
    image = _image_url(record.get("image"))
    return {
        "slug": str(record.get("url") or metadata.get("canonical_url") or "")
        .rstrip("/")
        .rsplit("/", 1)[-1],
        "title": record.get("headline") or metadata.get("title") or "",
        "description": record.get("description") or metadata.get("description") or "",
        "author_name": author.get("name") or "",
        "author_username": author.get("alternateName") or "",
        "published_at": record.get("datePublished") or "",
        "modified_at": record.get("dateModified") or "",
        "image_url": image or metadata.get("image_url", ""),
    }


PROFILE_SOURCE = MetadataSource(extract_provider_data=extract_profile_data)
PUBLICATION_SOURCE = MetadataSource(extract_provider_data=extract_publication_data)
POST_SOURCE = MetadataSource(extract_provider_data=extract_post_data)
