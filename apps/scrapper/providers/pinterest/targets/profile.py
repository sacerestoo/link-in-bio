from urllib.parse import urlsplit, urlunsplit

from contracts.source import MetadataSource
from providers.base import ProviderTarget
from providers.pinterest.source import (
    extract_metadata,
    extract_provider_data,
    fetch_pinterest_page,
)
from sources.fetcher import FetchMode


def _fetch_profile(url: str, mode: FetchMode, headers=None):
    parsed = urlsplit(url)
    username = parsed.path.strip("/").split("/", 1)[0]
    if not username:
        return fetch_pinterest_page(url, mode, headers=headers)
    canonical = urlunsplit((parsed.scheme, parsed.netloc, f"/{username}/", "", ""))
    return fetch_pinterest_page(canonical, mode, headers=headers)


TARGET = ProviderTarget(
    target_type="profile",
    source=MetadataSource(
        fetch=_fetch_profile,
        accepted_content_types=("application/json",),
        extract_metadata=extract_metadata,
        extract_provider_data=extract_provider_data,
    ),
)
