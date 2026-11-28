from contracts.source import MetadataSource
from providers.base import ProviderTarget
from providers.pinterest.source import (
    extract_metadata,
    extract_provider_data,
    fetch_pinterest_page,
)

TARGET = ProviderTarget(
    target_type="short_link",
    source=MetadataSource(
        fetch=fetch_pinterest_page,
        accepted_content_types=("application/json",),
        extract_metadata=extract_metadata,
        extract_provider_data=extract_provider_data,
    ),
)
