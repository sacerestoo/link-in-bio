# Generated from packages/contracts/src/metadata.ts. Do not edit.
from typing import Literal, TypedDict


class MetadataResponseFields(TypedDict):
    requested_url: str
    final_url: str
    http_status: int
    title: str | None
    description: str | None
    image_url: str | None
    site_name: str | None
    type: str | None
    canonical_url: str | None
    favicon_url: str | None
    target_type: str | None
    fetcher: Literal["Fetcher", "FetcherSession", "yt-dlp"]
    is_fallback: bool
