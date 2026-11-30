from typing import Literal, TypedDict

FetcherName = Literal["Fetcher", "FetcherSession", "yt-dlp"]


class MetadataFields(TypedDict):
    requested_url: str
    final_url: str
    http_status: int
    title: str
    description: str
    image_url: str
    site_name: str
    type: str
    canonical_url: str
    favicon_url: str


class MetadataResponseFields(MetadataFields):
    target_type: str | None
    fetcher: FetcherName
    is_fallback: bool
