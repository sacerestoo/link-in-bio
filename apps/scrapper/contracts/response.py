import json
import re
from collections.abc import Mapping
from importlib.resources import files
from typing import cast

from jsonschema import Draft202012Validator, ValidationError

from contracts.metadata_fields import FetcherName, MetadataFields
from contracts.provider_data_types import ProviderData
from contracts.provider_response_types import MetadataResponse

_PROVIDER_DATA_CONTRACT = files("contracts").joinpath("provider_data.schema.json")
_PROVIDER_DATA_VALIDATOR = Draft202012Validator(
    json.loads(_PROVIDER_DATA_CONTRACT.read_text())
)


class ProviderDataContractError(ValueError):
    """Raised when a provider returns fields outside its shared contract."""


def validate_provider_data(
    provider: str,
    value: Mapping[str, object],
) -> ProviderData:
    response_data = {"provider": provider, "provider_data": dict(value)}
    try:
        _PROVIDER_DATA_VALIDATOR.validate(response_data)
    except ValidationError as error:
        raise ProviderDataContractError(
            f"Invalid provider_data for {provider}: {error.message}"
        ) from error
    return cast(ProviderData, dict(value))


class ExtractedMetadata(MetadataFields):
    provider: str


def _snake_case_key(key: object) -> str:
    value = str(key)
    value = re.sub(r"([A-Z]+)([A-Z][a-z])", r"\1_\2", value)
    return re.sub(r"([a-z0-9])([A-Z])", r"\1_\2", value).lower()


def _normalize_response_value(value: object) -> object:
    if isinstance(value, Mapping):
        return {
            _snake_case_key(key): _normalize_response_value(item)
            for key, item in value.items()
        }
    if isinstance(value, (list, tuple)):
        return [
            _normalize_response_value(item)
            if isinstance(item, (Mapping, list, tuple))
            else item
            for item in value
        ]
    if value == "":
        return None
    return value


def _normalize_provider_data(
    provider_data: Mapping[str, object],
) -> dict[str, object]:
    return {
        _snake_case_key(key): _normalize_response_value(value)
        for key, value in provider_data.items()
    }


def build_metadata_response(
    metadata: ExtractedMetadata,
    *,
    fetcher: FetcherName,
    target_type: str | None = None,
    provider_data: Mapping[str, object] | None = None,
    is_fallback: bool = False,
) -> MetadataResponse:
    normalized_provider_data = validate_provider_data(
        metadata["provider"],
        _normalize_provider_data(provider_data or {}),
    )
    return cast(
        MetadataResponse,
        {
            **metadata,
            "title": metadata["title"] or None,
            "description": metadata["description"] or None,
            "image_url": metadata["image_url"] or None,
            "site_name": metadata["site_name"] or None,
            "type": metadata["type"] or None,
            "canonical_url": metadata["canonical_url"] or None,
            "favicon_url": metadata["favicon_url"] or None,
            "target_type": target_type,
            "provider_data": normalized_provider_data,
            "fetcher": fetcher,
            "is_fallback": is_fallback,
        },
    )
