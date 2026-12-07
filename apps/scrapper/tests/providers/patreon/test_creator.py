import pytest

from tests.live_availability import live_metadata
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import (
    as_str,
    assert_common_response,
)

LIVE_URL = LIVE_TARGET_URLS["patreon"]["creator"]


@pytest.mark.live
def test_patreon_creator_live_response_matches_contract(caplog):
    response = live_metadata(
        LIVE_URL, caplog=caplog, provider="patreon", target="creator"
    )

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "patreon"
    provider_data = response["provider_data"]
    assert "about" in provider_data
    assert "creator_name" in provider_data
    assert "profile_image_url" in provider_data
    assert response["target_type"] == "creator"
    assert provider_data["creator_name"]
    assert provider_data["about"]
    assert as_str(provider_data["profile_image_url"]).startswith("https://")
