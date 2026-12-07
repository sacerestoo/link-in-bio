import pytest

from tests.live_availability import live_metadata
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import (
    as_str,
    assert_common_response,
)

LIVE_URL = LIVE_TARGET_URLS["linkedin"]["profile"]


@pytest.mark.live
def test_linkedin_profile_live_response_matches_contract(caplog):
    response = live_metadata(
        LIVE_URL, caplog=caplog, provider="linkedin", target="profile"
    )

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "linkedin"
    provider_data = response["provider_data"]
    assert "full_name" in provider_data
    assert "headline" in provider_data
    assert "person_slug" in provider_data
    assert "profile_image_url" in provider_data
    assert response["target_type"] == "profile"
    assert provider_data["person_slug"] == "satyanadella"
    assert provider_data["full_name"]
    assert provider_data["headline"]
    assert as_str(provider_data["profile_image_url"]).startswith("https://")
