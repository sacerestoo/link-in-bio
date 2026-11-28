import json
import re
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
            if isinstance(record, dict):
                graph = record.get("@graph")
                if isinstance(graph, list):
                    records.extend(item for item in graph if isinstance(item, dict))
                records.append(record)
    return records


def _meta(page) -> dict[str, str]:
    values: dict[str, str] = {}
    for element in page.css("meta"):
        attrs = element.attrib
        key = (attrs.get("property") or attrs.get("name") or "").casefold()
        content = attrs.get("content", "").strip()
        if key and content:
            values.setdefault(key, content)
    return values


def _profile_record(page) -> Mapping[str, object]:
    for record in _json_ld(page):
        if record.get("@type") != "ProfilePage":
            continue
        person = record.get("mainEntity")
        if isinstance(person, dict):
            return {**record, **person}
    return {}


def extract_creator_data(
    page: object, metadata: ExtractedMetadata
) -> dict[str, object]:
    record = _profile_record(page)
    image = record.get("image")
    if isinstance(image, dict):
        image = image.get("contentUrl") or image.get("thumbnailUrl") or ""
    final_url = str(metadata.get("canonical_url") or metadata["final_url"])
    creator_url = str(record.get("url") or final_url)
    return {
        "creator_name": record.get("name") or metadata.get("title") or "",
        "creator_url": creator_url,
        "creator_handle": creator_url.rstrip("/").rsplit("/", 1)[-1],
        "about": record.get("description") or metadata.get("description") or "",
        "profile_image_url": image or metadata.get("image_url") or "",
        "social_links": record.get("sameAs") or [],
    }


def extract_post_data(page: object, metadata: ExtractedMetadata) -> dict[str, object]:
    values = _meta(page)
    canonical = str(metadata.get("canonical_url") or metadata["final_url"])
    path = canonical.rstrip("/").rsplit("/", 1)[-1]
    id_match = re.search(r"(\d+)$", path)
    title = values.get("og:title", "")
    creator_name = title.rsplit(" | ", 1)[-1] if " | " in title else ""
    return {
        "post_id": id_match.group(1) if id_match else path,
        "title": title.split(" | ", 1)[0],
        "creator_name": creator_name,
        "published_at": values.get("article:published_time", ""),
        "modified_at": values.get("article:modified_time", ""),
        "description": values.get("og:description", "")
        or values.get("description", ""),
        "image_url": values.get("og:image", "") or metadata.get("image_url", ""),
    }


CREATOR_SOURCE = MetadataSource(extract_provider_data=extract_creator_data)
POST_SOURCE = MetadataSource(extract_provider_data=extract_post_data)
