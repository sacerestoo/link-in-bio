from contracts.source import MetadataSource
from providers.base import ProviderTarget
from providers.ghost.source import (
    extract_publication_data,
    extract_publication_metadata,
    fetch_ghost_page,
)

TARGET = ProviderTarget(
    target_type="publication",
    source=MetadataSource(
        fetch=fetch_ghost_page,
        extract_metadata=extract_publication_metadata,
        extract_provider_data=extract_publication_data,
    ),
)
