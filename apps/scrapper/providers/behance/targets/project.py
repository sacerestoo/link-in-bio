from contracts.source import MetadataSource
from providers.base import ProviderTarget
from providers.behance.source import (
    extract_project_data,
    extract_project_metadata,
    fetch_behance_page,
)

TARGET = ProviderTarget(
    target_type="project",
    source=MetadataSource(
        fetch=fetch_behance_page,
        extract_metadata=extract_project_metadata,
        extract_provider_data=extract_project_data,
    ),
)
