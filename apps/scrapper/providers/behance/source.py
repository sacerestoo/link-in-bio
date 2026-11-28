import json
import re
from collections.abc import Iterator, Mapping
from html.parser import HTMLParser
from typing import Any
from urllib.parse import urlsplit

from contracts.response import ExtractedMetadata
from sources.fetcher import FetchMode, fetch_page
from sources.html_metadata import extract_metadata as extract_html_metadata

_MAX_IMAGES = 30


class _StoreParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self._active = False
        self._parts: list[str] = []
        self.value = ""

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag == "script" and dict(attrs).get("id") == "beconfig-store_state":
            self._active = True
            self._parts = []

    def handle_endtag(self, tag: str) -> None:
        if tag == "script" and self._active:
            self.value = "".join(self._parts)
            self._active = False

    def handle_data(self, data: str) -> None:
        if self._active:
            self._parts.append(data)


def _body_text(page: Any) -> str:
    body = getattr(page, "body", b"") or b""
    return (
        body.decode("utf-8", errors="replace") if isinstance(body, bytes) else str(body)
    )


def fetch_behance_page(url: str, mode: FetchMode, headers=None):
    return fetch_page(url, mode, headers=headers)


def _state(page: Any) -> dict[str, object]:
    parser = _StoreParser()
    parser.feed(_body_text(page))
    if not parser.value:
        return {}
    try:
        value = json.loads(parser.value)
    except json.JSONDecodeError:
        return {}
    return value if isinstance(value, dict) else {}


def _walk(value: object) -> Iterator[dict[str, object]]:
    if isinstance(value, dict):
        yield value
        for child in value.values():
            yield from _walk(child)
    elif isinstance(value, list):
        for child in value:
            yield from _walk(child)


def _mapping(value: object) -> dict[str, object]:
    return value if isinstance(value, dict) else {}


def _string(value: object) -> str:
    return value.strip() if isinstance(value, str) else ""


def _first_string(mapping: Mapping[str, object], *keys: str) -> str:
    for key in keys:
        value = mapping.get(key)
        if isinstance(value, str) and value.strip():
            return value.strip()
    return ""


def _plain_text(value: object) -> str:
    if not isinstance(value, str):
        return ""
    return " ".join(re.sub(r"<[^>]+>", " ", value).split())[:2000]


def _project(page: Any) -> dict[str, object]:
    state = _state(page)
    project_root = _mapping(state.get("project"))
    return _mapping(project_root.get("project")) or project_root


def _profile(page: Any) -> dict[str, object]:
    state = _state(page)
    return next(
        (
            item
            for item in _walk(state)
            if _first_string(item, "username", "user_name")
            and any(
                key in item
                for key in ("displayName", "display_name", "first_name", "occupation")
            )
        ),
        {},
    )


def _image_url(value: object) -> str:
    if isinstance(value, str):
        return value if value.startswith("https://") else ""
    mapping = _mapping(value)
    image_sizes = _mapping(mapping.get("imageSizes"))
    sizes = image_sizes.get("allAvailable")
    if isinstance(sizes, list):
        jpgs = [
            item
            for item in sizes
            if isinstance(item, dict)
            and item.get("type") == "JPG"
            and isinstance(item.get("url"), str)
        ]
        if jpgs:
            best = max(jpgs, key=lambda item: item.get("width") or 0)
            return _string(best.get("url"))
    return _first_string(mapping, "url", "src", "original")


def _project_images(project: Mapping[str, object]) -> list[dict[str, object]]:
    modules = project.get("modules")
    if not isinstance(modules, list):
        return []
    images: list[dict[str, object]] = []
    for module in modules:
        if not isinstance(module, dict):
            continue
        module_type = _first_string(module, "__typename", "type", "module_type")
        if module_type and "image" not in module_type.casefold():
            continue
        image = _image_url(module) or _image_url(
            module.get("src") or module.get("sizes") or module.get("image")
        )
        if image:
            images.append(
                {"image_url": image, "caption": _first_string(module, "caption", "alt")}
            )
        if len(images) >= _MAX_IMAGES:
            break
    return images


def _project_tags(project: Mapping[str, object]) -> list[str]:
    values: list[str] = []
    for key in ("tags", "tools", "creativeFields", "fields"):
        items = project.get(key)
        if not isinstance(items, list):
            continue
        for item in items:
            if isinstance(item, str):
                label = item.strip()
            elif isinstance(item, dict):
                label = _first_string(item, "name", "title", "label")
            else:
                label = ""
            if label and label not in values:
                values.append(label)
    return values


def _override_metadata(
    page: Any,
    requested_url: str,
    final_url: str,
    provider: str,
    title: str,
    description: str,
    image_url: str,
    canonical_url: str,
) -> ExtractedMetadata:
    metadata = extract_html_metadata(page, requested_url, final_url, provider)
    if title:
        metadata["title"] = title[:500]
    if description:
        metadata["description"] = _plain_text(description)
    if image_url:
        metadata["image_url"] = image_url
    if canonical_url:
        metadata["canonical_url"] = canonical_url
    return metadata


def extract_profile_metadata(
    page: Any, requested_url: str, final_url: str, provider: str
) -> ExtractedMetadata:
    profile = _profile(page)
    return _override_metadata(
        page,
        requested_url,
        final_url,
        provider,
        _first_string(profile, "displayName", "display_name", "name"),
        _first_string(profile, "about", "bio", "description"),
        _image_url(profile.get("images") or profile.get("profileImage")),
        _first_string(profile, "url", "profile_url"),
    )


def extract_project_metadata(
    page: Any, requested_url: str, final_url: str, provider: str
) -> ExtractedMetadata:
    project = _project(page)
    return _override_metadata(
        page,
        requested_url,
        final_url,
        provider,
        _first_string(project, "name", "title"),
        _first_string(project, "description", "descriptionHtml"),
        _image_url(project.get("covers") or project.get("cover")),
        _first_string(project, "url", "permalink"),
    )


def extract_profile_data(page: Any, metadata: ExtractedMetadata) -> dict[str, object]:
    profile = _profile(page)
    url = _first_string(profile, "url", "profile_url") or metadata["canonical_url"]
    username = _first_string(profile, "username", "user_name")
    if not username:
        username = urlsplit(metadata["requested_url"]).path.strip("/").split("/")[0]
    stats = _mapping(profile.get("stats"))
    return {
        "username": username,
        "display_name": _first_string(profile, "displayName", "display_name", "name")
        or metadata["title"],
        "profile_url": url,
        "bio": _first_string(profile, "about", "bio", "description")
        or metadata["description"],
        "occupation": _first_string(profile, "occupation", "headline"),
        "location": _first_string(profile, "location"),
        "avatar_url": _image_url(profile.get("images") or profile.get("profileImage"))
        or metadata["image_url"],
        "follower_count": stats.get("followers", profile.get("followers")),
        "project_count": stats.get("projects", profile.get("projectCount")),
    }


def extract_project_data(page: Any, metadata: ExtractedMetadata) -> dict[str, object]:
    project = _project(page)
    project_url = (
        _first_string(project, "url", "permalink") or metadata["canonical_url"]
    )
    project_id = project.get("id") or project.get("project_id")
    if not project_id:
        match = re.search(r"/gallery/(\d+)", metadata["requested_url"])
        project_id = match.group(1) if match else ""
    owners = project.get("owners") or project.get("owner") or project.get("user")
    if isinstance(owners, list):
        owners = owners[0] if owners else {}
    owner = _mapping(owners)
    return {
        "project_id": str(project_id),
        "project_title": _first_string(project, "name", "title") or metadata["title"],
        "project_url": project_url,
        "description": _plain_text(
            _first_string(project, "description", "descriptionHtml")
        )
        or metadata["description"],
        "published_at": project.get("published_on") or project.get("publishedOn"),
        "modified_at": project.get("modified_on") or project.get("modifiedOn"),
        "owner_name": _first_string(
            owner, "displayName", "display_name", "name", "username"
        ),
        "owner_url": _first_string(owner, "url", "profile_url"),
        "image_urls": _project_images(project),
        "tags": _project_tags(project),
    }
