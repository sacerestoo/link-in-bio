import json
import re
from html.parser import HTMLParser
from typing import Any
from urllib.parse import parse_qs, urlsplit

from contracts.response import ExtractedMetadata
from sources.html_metadata import extract_metadata as extract_html_metadata

_MAX_TRACKS = 50


class _JsonLdParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self._active = False
        self._parts: list[str] = []
        self.scripts: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if (
            tag == "script"
            and (dict(attrs).get("type") or "").casefold() == "application/ld+json"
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


def _body_text(page: Any) -> str:
    body = getattr(page, "body", b"") or b""
    return (
        body.decode("utf-8", errors="replace") if isinstance(body, bytes) else str(body)
    )


def _mappings(value: object):
    if isinstance(value, dict):
        yield value
        graph = value.get("@graph")
        if isinstance(graph, list):
            yield from _mappings(graph)
    elif isinstance(value, list):
        for item in value:
            yield from _mappings(item)


def _entities(page: Any) -> list[dict[str, object]]:
    parser = _JsonLdParser()
    parser.feed(_body_text(page))
    entities: list[dict[str, object]] = []
    for script in parser.scripts:
        try:
            payload = json.loads(script)
        except json.JSONDecodeError:
            continue
        entities.extend(_mappings(payload))
    return entities


def _types(entity: dict[str, object]) -> set[str]:
    value = entity.get("@type")
    values = value if isinstance(value, list) else [value]
    return {item for item in values if isinstance(item, str)}


def _entity(page: Any) -> dict[str, object]:
    entities = _entities(page)
    requested_url = str(getattr(page, "url", ""))
    if parse_qs(urlsplit(requested_url).query).get("i"):
        match = next(
            (item for item in entities if "MusicComposition" in _types(item)), None
        )
        if match:
            return match
    return next(iter(entities), {})


def _mapping(value: object) -> dict[str, object]:
    return value if isinstance(value, dict) else {}


def _string(value: object) -> str:
    return value.strip() if isinstance(value, str) else ""


def _text(value: object) -> str:
    if not isinstance(value, str):
        return ""
    parser = _TextParser()
    parser.feed(value)
    return " ".join(" ".join(parser.parts).split())


def _image(entity: dict[str, object]) -> str:
    value = entity.get("image") or entity.get("thumbnailUrl")
    if isinstance(value, list):
        value = value[0] if value else ""
    if isinstance(value, dict):
        value = value.get("url")
    return _string(value)


def _artist(entity: dict[str, object]) -> dict[str, object]:
    for key in ("byArtist", "artist", "author"):
        value = entity.get(key)
        if isinstance(value, list):
            value = value[0] if value else {}
        if isinstance(value, dict):
            return value
    return {}


def _identifier(value: object, pattern: str) -> str:
    candidate = _string(value)
    match = re.search(pattern, candidate)
    return match.group(1) if match else ""


def _song_id(page: Any, entity: dict[str, object]) -> str:
    requested_url = str(getattr(page, "url", ""))
    selected = parse_qs(urlsplit(requested_url).query).get("i", [""])[0]
    if selected:
        return selected
    return _identifier(entity.get("url"), r"/song/[^/]+/(\d+)")


def _tracks(entity: dict[str, object]) -> list[dict[str, object]]:
    value = entity.get("track") or entity.get("tracks") or []
    if isinstance(value, dict):
        value = value.get("itemListElement", [])
    if not isinstance(value, list):
        return []
    tracks: list[dict[str, object]] = []
    for item in value[:_MAX_TRACKS]:
        if not isinstance(item, dict):
            continue
        recording = _mapping(item.get("item")) or item
        track_url = _string(recording.get("url"))
        tracks.append(
            {
                "song_id": _identifier(track_url, r"/song/[^/]+/(\d+)"),
                "song_name": _string(recording.get("name")),
                "song_url": track_url,
                "duration": _string(recording.get("duration")),
            }
        )
    return tracks


def extract_metadata(
    page: Any,
    requested_url: str,
    final_url: str,
    provider: str,
) -> ExtractedMetadata:
    metadata = extract_html_metadata(page, requested_url, final_url, provider)
    entity = _entity(page)
    title = _string(entity.get("name"))
    description = _text(entity.get("description"))
    image = _image(entity)
    canonical = _string(entity.get("url"))
    if title:
        metadata["title"] = title[:500]
    if description:
        metadata["description"] = description[:2000]
    if image:
        metadata["image_url"] = image
    if canonical:
        metadata["canonical_url"] = canonical
    return metadata


def extract_artist_data(page: Any, metadata: ExtractedMetadata) -> dict[str, object]:
    entity = _entity(page)
    artist_url = _string(entity.get("url")) or metadata["canonical_url"]
    return {
        "artist_id": _identifier(artist_url, r"/artist/[^/]+/(\d+)"),
        "artist_name": _string(entity.get("name")) or metadata["title"],
        "artist_url": artist_url,
        "description": metadata["description"],
        "image_url": _image(entity) or metadata["image_url"],
    }


def extract_album_data(page: Any, metadata: ExtractedMetadata) -> dict[str, object]:
    entity = _entity(page)
    artist = _artist(entity)
    album_url = _string(entity.get("url")) or metadata["canonical_url"]
    tracks = _tracks(entity)
    track_count = entity.get("numTracks")
    return {
        "album_id": _identifier(album_url, r"/album/[^/]+/(\d+)"),
        "album_name": _string(entity.get("name")) or metadata["title"],
        "album_url": album_url,
        "artist_name": _string(artist.get("name")),
        "artist_url": _string(artist.get("url")),
        "release_date": _string(entity.get("datePublished")),
        "track_count": track_count if isinstance(track_count, int) else len(tracks),
        "tracks": tracks,
        "image_url": _image(entity) or metadata["image_url"],
    }


def extract_song_data(page: Any, metadata: ExtractedMetadata) -> dict[str, object]:
    entity = _entity(page)
    audio = _mapping(entity.get("audio"))
    record = _mapping(audio.get("audio")) or audio or entity
    artist = _artist(entity) or _artist(record)
    album = _mapping(entity.get("inAlbum")) or _mapping(record.get("inAlbum"))
    album_url = _string(album.get("url"))
    return {
        "song_id": _song_id(page, entity),
        "song_name": _string(record.get("name"))
        or _string(entity.get("name"))
        or metadata["title"],
        "song_url": _string(record.get("url"))
        or _string(entity.get("url"))
        or metadata["canonical_url"],
        "artist_name": _string(artist.get("name")),
        "artist_url": _string(artist.get("url")),
        "album_name": _string(album.get("name")),
        "album_id": _identifier(album_url, r"/album/[^/]+/(\d+)"),
        "album_url": album_url,
        "release_date": _string(record.get("datePublished"))
        or _string(entity.get("datePublished")),
        "duration": _string(record.get("duration"))
        or _string(entity.get("timeRequired")),
        "preview_url": _string(_mapping(entity.get("audio")).get("contentUrl")),
        "image_url": _image(record) or _image(entity) or metadata["image_url"],
    }


def extract_playlist_data(page: Any, metadata: ExtractedMetadata) -> dict[str, object]:
    entity = _entity(page)
    playlist_url = _string(entity.get("url")) or metadata["canonical_url"]
    tracks = _tracks(entity)
    track_count = entity.get("numTracks")
    return {
        "playlist_id": _identifier(playlist_url, r"/playlist/[^/]+/([^/?]+)"),
        "playlist_name": _string(entity.get("name")) or metadata["title"],
        "playlist_url": playlist_url,
        "description": metadata["description"],
        "track_count": track_count if isinstance(track_count, int) else len(tracks),
        "tracks": tracks,
        "image_url": _image(entity) or metadata["image_url"],
    }
