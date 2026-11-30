import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import (
    as_str,
    assert_common_response,
)

LIVE_URL = LIVE_TARGET_URLS["linkedin"]["profile"]


@pytest.mark.live
def test_linkedin_profile_live_response_matches_contract():
    response = process_metadata_request(LIVE_URL, provider="linkedin", target="profile")
    provider_data = response["provider_data"]

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "linkedin"
    assert response["target_type"] == "profile"
    assert provider_data["person_slug"] == "satyanadella"
    assert provider_data["full_name"]
    assert provider_data["headline"]
    assert as_str(provider_data["profile_image_url"]).startswith("https://")
