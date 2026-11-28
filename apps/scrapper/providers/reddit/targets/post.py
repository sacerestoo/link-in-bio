from contracts.source import MetadataSource
from providers.base import ProviderTarget
from providers.reddit.source import (
    extract_metadata,
    extract_post_data,
    fetch_reddit_page,
)

TARGET = ProviderTarget(
    target_type="post",
    source=MetadataSource(
        fetch=fetch_reddit_page,
        accepted_content_types=("application/json",),
        extract_metadata=extract_metadata,
        extract_provider_data=extract_post_data,
    ),
)
