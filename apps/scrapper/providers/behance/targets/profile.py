from contracts.source import MetadataSource
from providers.base import ProviderTarget
from providers.behance.source import (
    extract_profile_data,
    extract_profile_metadata,
    fetch_behance_page,
)

TARGET = ProviderTarget(
    target_type="profile",
    source=MetadataSource(
        fetch=fetch_behance_page,
        extract_metadata=extract_profile_metadata,
        extract_provider_data=extract_profile_data,
    ),
)
