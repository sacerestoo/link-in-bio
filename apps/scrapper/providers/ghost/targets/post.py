from contracts.source import MetadataSource
from providers.base import ProviderTarget
from providers.ghost.source import (
    extract_post_data,
    extract_post_metadata,
    fetch_ghost_page,
)

TARGET = ProviderTarget(
    target_type="post",
    source=MetadataSource(
        fetch=fetch_ghost_page,
        extract_metadata=extract_post_metadata,
        extract_provider_data=extract_post_data,
    ),
)
