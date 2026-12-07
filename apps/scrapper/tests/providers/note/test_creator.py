import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import (
    as_str,
    assert_common_response,
)

LIVE_URL = LIVE_TARGET_URLS["note"]["creator"]


@pytest.mark.live
def test_note_creator_live_response_matches_contract():
    response = process_metadata_request(LIVE_URL, provider="note", target="creator")

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "note"
    provider_data = response["provider_data"]
    assert "bio" in provider_data
    assert "display_name" in provider_data
    assert "profile_image_url" in provider_data
    assert "username" in provider_data
    assert response["target_type"] == "creator"
    assert as_str(provider_data.get("creator_id")).isdigit()
    assert provider_data["username"] == "info"
    assert provider_data["display_name"]
    assert provider_data["bio"]
    assert as_str(provider_data["profile_image_url"]).startswith("https://")
