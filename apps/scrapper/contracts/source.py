from collections.abc import Callable, Mapping
from dataclasses import dataclass
from typing import Any, Literal, Protocol

from contracts.response import ExtractedMetadata, FetcherName

FetchMode = Literal["fetcher", "session"]


class FetchedPage(Protocol):
    """The response fields extractors read from a fetched or synthetic page."""

    @property
    def status(self) -> int: ...

    @property
    def url(self) -> str: ...


PageFetcher = Callable[..., Any]
MetadataExtractor = Callable[[Any, str, str, str], ExtractedMetadata]
ProviderDataExtractor = Callable[[Any, ExtractedMetadata], dict[str, object]]
TargetTypeResolver = Callable[[Any, ExtractedMetadata], str | None]
ProviderTargetResolver = Callable[[Any, str, str, FetchMode], tuple[str, str] | None]


@dataclass(frozen=True, slots=True)
class MetadataSource:
    """Optional source behavior declared by a provider target."""

    fetch: PageFetcher | None = None
    headers: Mapping[str, str] | None = None
    accepted_content_types: tuple[str, ...] | None = None
    fetcher_name: FetcherName | None = None
    extract_metadata: MetadataExtractor | None = None
    extract_provider_data: ProviderDataExtractor | None = None
    resolve_target_type: TargetTypeResolver | None = None
    resolve_provider_target: ProviderTargetResolver | None = None
