import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import (
    as_str,
    assert_common_response,
)

PROFILE_URLS = tuple(
    url
    for kind, url in LIVE_TARGET_URLS["pinterest"].items()
    if kind.startswith("profile")
)


@pytest.mark.live
@pytest.mark.parametrize("live_url", PROFILE_URLS)
def test_pinterest_profile_live_response_matches_contract(live_url):
    response = process_metadata_request(
        live_url, provider="pinterest", target="profile"
    )

    assert_common_response(response, live_url)
    assert response["is_fallback"] is False
    assert response["provider"] == "pinterest"
    provider_data = response["provider_data"]
    assert "author_name" in provider_data
    assert "author_url" in provider_data
    assert response["target_type"] == "profile"
    assert response["canonical_url"] == LIVE_TARGET_URLS["pinterest"]["profile"]
    assert provider_data["author_name"] == "Pinterest"
    assert as_str(provider_data["author_url"]).endswith("/pinterest/")
