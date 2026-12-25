import json
import logging
import re
from collections.abc import Mapping
from dataclasses import dataclass
from urllib.parse import urlsplit

from contracts.errors import MetadataRequestError
from contracts.response import ExtractedMetadata
from sources.fetcher import FetchMode, fetch_page

_API_URL = "https://api.fxtwitter.com/2"
_X_FAVICON = "https://abs.twimg.com/favicons/twitter.3.ico"
_TWEET_ID = re.compile(r"\d{1,40}")
_HANDLE = re.compile(r"[A-Za-z0-9_]{1,15}")
_MAX_RECENT_POSTS = 8
logger = logging.getLogger(__name__)


@dataclass(frozen=True, slots=True)
class FxTwitterPage:
    body: bytes
    status: int
    url: str
    headers: Mapping[str, str]


def _tweet_id_from_url(url: str) -> str:
    segments = urlsplit(url).path.strip("/").split("/")
    try:
        status_index = segments.index("status")
    except ValueError:
        raise MetadataRequestError("The X post URL is invalid.") from None
    tweet_id = segments[status_index + 1] if status_index + 1 < len(segments) else ""
    if not _TWEET_ID.fullmatch(tweet_id):
        raise MetadataRequestError("The X post URL is invalid.")
    return tweet_id


def _handle_from_url(url: str) -> str:
    handle = urlsplit(url).path.strip("/")
    if not _HANDLE.fullmatch(handle):
        raise MetadataRequestError("The X profile URL is invalid.")
    return handle


def _request(path: str, mode: FetchMode, headers: Mapping[str, str] | None):
    return fetch_page(
        f"{_API_URL}/{path}",
        mode,
        headers={"Accept": "application/json", **(headers or {})},
    )


def _payload(page) -> dict:
    try:
        payload = json.loads(page.body or b"")
    except (UnicodeDecodeError, json.JSONDecodeError):
        raise MetadataRequestError("FxTwitter returned invalid JSON.", 502) from None
    if not isinstance(payload, dict) or payload.get("code") != 200:
        raise MetadataRequestError(
            "FxTwitter could not return the requested data.", 502
        )
    return payload


def _fetch_tweet(url: str, mode: FetchMode, headers: Mapping[str, str] | None = None):
    return _request(f"status/{_tweet_id_from_url(url)}", mode, headers)


def _fetch_profile(url: str, mode: FetchMode, headers: Mapping[str, str] | None = None):
    handle = _handle_from_url(url)
    page = _request(f"profile/{handle}", mode, headers)
    # FxTwitter has returned a transient 404 for existing profiles.
    if page.status == 404 or 500 <= page.status < 600:
        page = _request(f"profile/{handle}", mode, headers)
    if not 200 <= page.status < 300:
        return page

    payload = _payload(page)
    statuses = []
    try:
        timeline = _request(f"profile/{handle}/media", mode, headers)
        if timeline.status == 404 or 500 <= timeline.status < 600:
            timeline = _request(f"profile/{handle}/statuses", mode, headers)
        if 200 <= timeline.status < 300:
            results = _payload(timeline).get("results")
            if isinstance(results, list):
                statuses = results
        else:
            logger.warning(
                "FxTwitter profile timeline returned status %s.", timeline.status
            )
    except Exception:
        logger.warning("FxTwitter profile timeline is unavailable.", exc_info=True)

    return FxTwitterPage(
        body=json.dumps(
            {"code": 200, "user": payload.get("user"), "statuses": statuses}
        ).encode(),
        status=page.status,
        url=url,
        headers={"content-type": "application/json"},
    )


def _string(value: object) -> str:
    return value if isinstance(value, str) else ""


def _object(value: object) -> dict:
    return value if isinstance(value, dict) else {}


def _user(value: object) -> dict[str, object]:
    user = _object(value)
    verification = _object(user.get("verification"))
    kind = _string(verification.get("type"))
    return {
        "id_str": _string(user.get("id")),
        "name": _string(user.get("name")),
        "screen_name": _string(user.get("screen_name")),
        "profile_image_url_https": _string(user.get("avatar_url")),
        "verified": verification.get("verified") is True,
        "verified_type": kind,
        "is_blue_verified": kind == "blue",
    }


def _media(value: object) -> list[dict[str, object]]:
    items = _object(value).get("all")
    if not isinstance(items, list):
        return []

    media = []
    for item in items:
        if not isinstance(item, dict):
            continue
        kind = _string(item.get("type"))
        image = _string(item.get("thumbnail_url"))
        if not image and kind == "photo":
            image = _string(item.get("url"))
        if not image:
            continue
        detail: dict[str, object] = {
            "media_url_https": image,
            "type": "animated_gif" if kind in ("gif", "animated_gif") else kind,
        }
        if isinstance(item.get("alt_text"), str):
            detail["ext_alt_text"] = item["alt_text"]
        if all(type(item.get(key)) is int for key in ("width", "height")):
            detail["original_info"] = {"width": item["width"], "height": item["height"]}
        formats = item.get("formats")
        if isinstance(formats, list):
            variants = []
            for format_item in formats:
                if not isinstance(format_item, dict) or not isinstance(
                    format_item.get("url"), str
                ):
                    continue
                container = _string(format_item.get("container"))
                content_type = {
                    "mp4": "video/mp4",
                    "m3u8": "application/x-mpegURL",
                }.get(container)
                if content_type:
                    variant = {"url": format_item["url"], "content_type": content_type}
                    if type(format_item.get("bitrate")) is int:
                        variant["bitrate"] = format_item["bitrate"]
                    variants.append(variant)
            detail["video_info"] = {"variants": variants}
        media.append(detail)
    return media


def _entities(raw: dict) -> dict[str, list[dict[str, object]]]:
    entities: dict[str, list[dict[str, object]]] = {
        key: [] for key in ("hashtags", "urls", "user_mentions", "symbols", "media")
    }
    facets = raw.get("facets")
    if not isinstance(facets, list):
        return entities

    for facet in facets:
        if not isinstance(facet, dict):
            continue
        kind = facet.get("type")
        indices = facet.get("indices")
        item: dict[str, object] = (
            {"indices": indices}
            if isinstance(indices, list) and all(type(i) is int for i in indices)
            else {}
        )
        original = _string(facet.get("original"))
        if kind in ("url", "media"):
            item["expanded_url"] = _string(facet.get("replacement")) or original
            item["display_url"] = _string(facet.get("display"))
            entities["urls" if kind == "url" else "media"].append(item)
        elif kind in ("hashtag", "symbol"):
            item["text"] = (original or _string(facet.get("display"))).lstrip("#$")
            entities["hashtags" if kind == "hashtag" else "symbols"].append(item)
        elif kind in ("mention", "user_mention"):
            item["screen_name"] = (original or _string(facet.get("display"))).lstrip(
                "@"
            )
            entities["user_mentions"].append(item)
    return entities


def _tweet(page, requested_url: str) -> dict:
    tweet = _object(_payload(page).get("status"))
    if tweet.get("id") != _tweet_id_from_url(requested_url):
        raise MetadataRequestError(
            "FxTwitter returned a different or unavailable post.", 502
        )
    if not isinstance(tweet.get("text"), str) or not isinstance(
        tweet.get("author"), dict
    ):
        raise MetadataRequestError("FxTwitter returned an incomplete post.", 502)
    return tweet


def _extract_tweet_metadata(
    page, requested_url: str, final_url: str, provider: str
) -> ExtractedMetadata:
    tweet = _tweet(page, requested_url)
    author = _object(tweet.get("author"))
    handle = _string(author.get("screen_name"))
    name = _string(author.get("name"))
    tweet_id = tweet["id"]
    canonical = (
        f"https://x.com/{handle}/status/{tweet_id}"
        if _HANDLE.fullmatch(handle)
        else f"https://x.com/i/status/{tweet_id}"
    )
    media = _media(tweet.get("media"))
    return {
        "requested_url": requested_url,
        "final_url": canonical,
        "provider": provider,
        "http_status": page.status,
        "title": f"{name} (@{handle}) on X"
        if name and _HANDLE.fullmatch(handle)
        else "X post",
        "description": _string(tweet.get("text"))[:2000],
        "image_url": _string(media[0].get("media_url_https")) if media else "",
        "site_name": "X (formerly Twitter)",
        "type": "article",
        "canonical_url": canonical,
        "favicon_url": _X_FAVICON,
    }


def _extract_tweet_data(page, metadata: ExtractedMetadata) -> dict[str, object]:
    tweet = _tweet(page, metadata["requested_url"])
    raw = _object(tweet.get("raw_text"))
    data: dict[str, object] = {
        "id_str": tweet["id"],
        "text": _string(raw.get("text")) or tweet["text"],
        "created_at": _string(tweet.get("created_at")),
        "lang": _string(tweet.get("lang")),
        "display_text_range": raw.get("display_text_range") or [],
        "user": _user(tweet.get("author")),
        "entities": _entities(raw),
        "media_details": _media(tweet.get("media")),
    }
    for source, target in (
        ("likes", "favorite_count"),
        ("replies", "conversation_count"),
    ):
        if type(tweet.get(source)) is int:
            data[target] = tweet[source]
    reply = _object(tweet.get("replying_to"))
    if isinstance(reply.get("screen_name"), str):
        data["in_reply_to_screen_name"] = reply["screen_name"]
    if isinstance(reply.get("status"), str):
        data["in_reply_to_status_id_str"] = reply["status"]
    quote = _object(tweet.get("quote"))
    if isinstance(quote.get("id"), str) and isinstance(quote.get("author"), dict):
        quote_raw = _object(quote.get("raw_text"))
        data["quoted_tweet"] = {
            "id_str": quote["id"],
            "text": _string(quote_raw.get("text")) or _string(quote.get("text")),
            "lang": _string(quote.get("lang")),
            "display_text_range": quote_raw.get("display_text_range") or [],
            "entities": _entities(quote_raw),
            "user": _user(quote["author"]),
            "media_details": _media(quote.get("media")),
        }
    return data


def _profile(page, requested_url: str) -> dict:
    user = _object(_payload(page).get("user"))
    handle = _string(user.get("screen_name"))
    if handle.casefold() != _handle_from_url(requested_url).casefold():
        raise MetadataRequestError(
            "FxTwitter returned a different or unavailable profile.", 502
        )
    return user


def _extract_profile_metadata(
    page, requested_url: str, final_url: str, provider: str
) -> ExtractedMetadata:
    user = _profile(page, requested_url)
    handle = user["screen_name"]
    name = _string(user.get("name"))
    canonical = f"https://x.com/{handle}"
    return {
        "requested_url": requested_url,
        "final_url": canonical,
        "provider": provider,
        "http_status": page.status,
        "title": f"{name} (@{handle}) on X" if name else f"@{handle} on X",
        "description": _string(user.get("description"))[:2000],
        "image_url": _string(user.get("avatar_url")),
        "site_name": "X (formerly Twitter)",
        "type": "profile",
        "canonical_url": canonical,
        "favicon_url": _X_FAVICON,
    }


def _extract_profile_data(page, metadata: ExtractedMetadata) -> dict[str, object]:
    user = _profile(page, metadata["requested_url"])
    statuses = _payload(page).get("statuses")
    posts: list[dict[str, str]] = []
    seen: set[str] = set()
    if isinstance(statuses, list):
        for status in statuses:
            if not isinstance(status, dict):
                continue
            tweet_id = _string(status.get("id"))
            if not _TWEET_ID.fullmatch(tweet_id):
                continue
            for media in _media(status.get("media")):
                thumbnail = _string(media.get("media_url_https"))
                if (
                    not thumbnail.startswith("https://pbs.twimg.com/")
                    or thumbnail in seen
                ):
                    continue
                seen.add(thumbnail)
                posts.append(
                    {
                        "id_str": tweet_id,
                        "permalink": f"https://x.com/i/status/{tweet_id}",
                        "thumbnail_url": thumbnail,
                    }
                )
                if len(posts) == _MAX_RECENT_POSTS:
                    break
            if len(posts) == _MAX_RECENT_POSTS:
                break

    data: dict[str, object] = {"recent_posts": posts}
    if type(user.get("followers")) is int:
        data["follower_count"] = user["followers"]
        data["follower_count_approximate"] = False
    return data
