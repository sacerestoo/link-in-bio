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
            if isinstance(record, dict):
                graph = record.get("@graph")
                if isinstance(graph, list):
                    records.extend(item for item in graph if isinstance(item, dict))
                records.append(record)
    return records


def _profile_record(page) -> Mapping[str, object]:
    for record in _json_ld(page):
        if record.get("@type") != "ProfilePage":
            continue
        person = record.get("mainEntity")
        if isinstance(person, dict):
            return {**record, **person}
        return record
    return {}


def extract_profile_data(
    page: object, metadata: ExtractedMetadata
) -> dict[str, object]:
    record = _profile_record(page)
    final_url = str(metadata.get("canonical_url") or metadata["final_url"])
    username = final_url.rstrip("/").rsplit("/", 1)[-1]
    profile_image = record.get("image") or metadata.get("image_url") or ""
    description = record.get("description") or metadata.get("description") or ""
    return {
        "username": username,
        "display_name": record.get("name") or metadata.get("title") or "",
        "bio": description,
        "profile_image_url": profile_image,
    }


def extract_shot_data(page: object, metadata: ExtractedMetadata) -> dict[str, object]:
    records = _json_ld(page)
    record = next(
        (
            item
            for item in records
            if item.get("@type") in {"VisualArtwork", "CreativeWork", "ImageObject"}
        ),
        {},
    )
    final_url = str(metadata.get("canonical_url") or metadata["final_url"])
    slug = final_url.rstrip("/").rsplit("/", 1)[-1]
    shot_id = slug.split("-", 1)[0]
    creator = record.get("creator") or record.get("author")
    author_name = creator.get("name", "") if isinstance(creator, dict) else ""
    image = record.get("image") or metadata.get("image_url") or ""
    if isinstance(image, dict):
        image = image.get("url", "")
    return {
        "shot_id": shot_id,
        "title": record.get("name") or metadata.get("title") or "",
        "author_name": author_name,
        "image_url": image,
        "published_at": record.get("datePublished") or "",
    }


PROFILE_SOURCE = MetadataSource(extract_provider_data=extract_profile_data)
SHOT_SOURCE = MetadataSource(extract_provider_data=extract_shot_data)
