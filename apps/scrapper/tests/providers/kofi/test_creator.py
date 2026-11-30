import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import (
    as_str,
    assert_common_response,
)

LIVE_URL = LIVE_TARGET_URLS["ko_fi"]["creator"]
FETCH_MODES = (("fetcher", "Fetcher"), ("session", "FetcherSession"))


@pytest.mark.live
@pytest.mark.parametrize(("mode", "expected_fetcher"), FETCH_MODES)
def test_ko_fi_creator_live_response_matches_contract(mode, expected_fetcher):
    response = process_metadata_request(
        LIVE_URL, provider="ko_fi", target="creator", mode=mode
    )

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "ko_fi"
    provider_data = response["provider_data"]
    assert "bio" in provider_data
    assert "creator_handle" in provider_data
    assert "display_name" in provider_data
    assert "profile_image_url" in provider_data
    assert "support_url" in provider_data
    assert "supporter_count" in provider_data
    assert response["target_type"] == "creator"
    assert response["fetcher"] == expected_fetcher
    assert isinstance(provider_data["creator_handle"], str)
    assert provider_data["creator_handle"]
    assert isinstance(provider_data["display_name"], str)
    assert provider_data["display_name"]
    assert isinstance(provider_data["bio"], str) and provider_data["bio"]
    assert type(provider_data["supporter_count"]) is int
    assert provider_data["supporter_count"] > 0
    assert as_str(provider_data["profile_image_url"]).startswith("https://")
    assert as_str(provider_data["support_url"]).startswith("https://ko-fi.com/")
