import re
from collections.abc import Mapping

from scrapling.fetchers import Fetcher

from contracts.metadata_response_fields import MetadataResponseFields
from contracts.settings import ADAPTIVE_SELECTORS_ENABLED
from sources.fetcher import FETCH_OPTIONS


def as_str(value: object) -> str:
    assert isinstance(value, str), value
    return value


def as_int(value: object) -> int:
    assert isinstance(value, int) and not isinstance(value, bool), value
    return value


def as_mapping(value: object) -> Mapping[str, object]:
    assert isinstance(value, Mapping), value
    return value


def as_mappings(value: object) -> list[Mapping[str, object]]:
    assert isinstance(value, list), value
    return [as_mapping(item) for item in value]


def _assert_snake_case_keys(value: object) -> None:
    if isinstance(value, Mapping):
        for key, item in value.items():
            assert isinstance(key, str)
            assert re.fullmatch(r"[a-z][a-z0-9]*(?:_[a-z0-9]+)*", key), key
            _assert_snake_case_keys(item)
    elif isinstance(value, (list, tuple)):
        for item in value:
            _assert_snake_case_keys(item)


def assert_common_response(response: Mapping[str, object], requested_url: str) -> None:
    assert Fetcher.adaptive is ADAPTIVE_SELECTORS_ENABLED
    assert FETCH_OPTIONS["selector_config"]["adaptive"] is ADAPTIVE_SELECTORS_ENABLED
    assert MetadataResponseFields.__required_keys__ <= response.keys()
    assert response["requested_url"] == requested_url
    assert isinstance(response["final_url"], str) and response["final_url"]
    http_status = response["http_status"]
    assert isinstance(http_status, int) and 200 <= http_status < 300
    assert response["title"] is None or isinstance(response["title"], str)
    assert response["description"] is None or isinstance(response["description"], str)
    assert response["image_url"] is None or isinstance(response["image_url"], str)
    assert response["site_name"] is None or isinstance(response["site_name"], str)
    assert response["type"] is None or isinstance(response["type"], str)
    assert response["canonical_url"] is None or isinstance(
        response["canonical_url"], str
    )
    assert response["favicon_url"] is None or isinstance(response["favicon_url"], str)
    assert isinstance(response["provider_data"], dict)
    _assert_snake_case_keys(response)
