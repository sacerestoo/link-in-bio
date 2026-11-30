import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import assert_common_response

LIVE_URL = LIVE_TARGET_URLS["apple_music"]["artist"]


@pytest.mark.live
def test_apple_music_artist_live_response_matches_contract():
    response = process_metadata_request(
        LIVE_URL, provider="apple_music", target="artist"
    )

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "apple_music"
    provider_data = response["provider_data"]
    assert "artist_name" in provider_data
    assert response["target_type"] == "artist"
    assert provider_data["artist_name"] == "Taylor Swift"
