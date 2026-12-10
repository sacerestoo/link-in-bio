from contracts.source import MetadataSource
from providers.base import ProviderTarget
from providers.ghost.source import resolve_ghost_provider_target
from sources.public_http import fetch_public_page

TARGET = ProviderTarget(
    target_type="webpage",
    source=MetadataSource(
        fetch=fetch_public_page, resolve_provider_target=resolve_ghost_provider_target
    ),
)
