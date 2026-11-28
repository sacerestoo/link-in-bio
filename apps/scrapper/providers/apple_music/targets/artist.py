from contracts.source import MetadataSource
from providers.apple_music.source import extract_artist_data, extract_metadata
from providers.base import ProviderTarget

TARGET = ProviderTarget(
    target_type="artist",
    source=MetadataSource(
        extract_metadata=extract_metadata,
        extract_provider_data=extract_artist_data,
    ),
)
