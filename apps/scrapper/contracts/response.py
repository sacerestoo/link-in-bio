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
_PROVIDER_DATA_SCHEMAS = {
    provider["properties"]["provider"]["const"]: provider["properties"]["provider_data"]
    for provider in json.loads(_PROVIDER_DATA_CONTRACT.read_text())["oneOf"]
}
_PROVIDER_DATA_VALIDATORS = {
    provider: Draft202012Validator(schema)
    for provider, schema in _PROVIDER_DATA_SCHEMAS.items()
}


class ProviderDataContractError(ValueError):
    """Raised when a provider returns fields outside its shared contract."""


def _safe_field(value: object) -> str:
    name = str(value)
    return name if re.fullmatch(r"[a-zA-Z0-9_]{1,64}", name) else "unknown"


def _validation_detail(error: ValidationError) -> str:
    path = (
        ".".join(_safe_field(part) for part in error.absolute_path) or "provider_data"
    )
    if isinstance(error.instance, Mapping):
        if error.validator == "required" and isinstance(error.validator_value, list):
            missing = [
                _safe_field(key)
                for key in error.validator_value
                if key not in error.instance
            ]
            return f"{path}: missing field {', '.join(missing[:8])}"
        if error.validator == "additionalProperties" and isinstance(
            error.schema, Mapping
        ):
            allowed = error.schema.get("properties", {})
            extra = sorted(
                _safe_field(key) for key in error.instance if key not in allowed
            )
            return f"{path}: unsupported field {', '.join(extra[:8])}"
    checks = error.context or [error]
    for check in error.context:
        if check.validator in {"pattern", "required", "additionalProperties"}:
            return _validation_detail(check)
    expected = sorted(
        {
            item.validator_value
            for item in checks
            if item.validator == "type"
            and isinstance(item.validator_value, str)
            and item.validator_value
            in {"array", "boolean", "integer", "null", "number", "object", "string"}
        }
    )
    if expected:
        actual = type(error.instance).__name__
        return f"{path}: expected {' or '.join(expected)}, got {_safe_field(actual)}"
    return f"{path}: {_safe_field(error.validator)} constraint failed"


def validate_provider_data(
    provider: str,
    value: Mapping[str, object],
) -> ProviderData:
    validator = _PROVIDER_DATA_VALIDATORS.get(provider)
    if validator is None:
        raise ProviderDataContractError("Unregistered metadata provider.")
    try:
        validator.validate(dict(value))
    except ValidationError as error:
        raise ProviderDataContractError(
            f"Invalid provider_data for {provider}: {_validation_detail(error)}"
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
