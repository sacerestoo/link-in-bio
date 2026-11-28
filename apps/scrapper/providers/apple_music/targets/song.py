from contracts.source import MetadataSource
from providers.apple_music.source import extract_metadata, extract_song_data
from providers.base import ProviderTarget

TARGET = ProviderTarget(
    target_type="song",
    source=MetadataSource(
        extract_metadata=extract_metadata,
        extract_provider_data=extract_song_data,
    ),
)
