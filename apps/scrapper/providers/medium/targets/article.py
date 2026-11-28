from contracts.source import MetadataSource
from providers.base import ProviderTarget
from providers.medium.source import (
    extract_article_data,
    extract_metadata,
    fetch_medium_feed,
)

TARGET = ProviderTarget(
    target_type="article",
    source=MetadataSource(
        fetch=fetch_medium_feed,
        accepted_content_types=("application/rss+xml", "application/xml", "text/xml"),
        extract_metadata=extract_metadata,
        extract_provider_data=extract_article_data,
    ),
)
