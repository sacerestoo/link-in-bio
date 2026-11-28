from contracts.source import MetadataSource
from providers.base import ProviderTarget
from providers.ghost.source import resolve_ghost_provider_target

TARGET = ProviderTarget(
    target_type="webpage",
    source=MetadataSource(resolve_provider_target=resolve_ghost_provider_target),
)
