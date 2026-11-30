import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import (
    as_int,
    assert_common_response,
)

LIVE_URL = LIVE_TARGET_URLS["apple_music"]["playlist"]


@pytest.mark.live
def test_apple_music_playlist_live_response_matches_contract():
    response = process_metadata_request(
        LIVE_URL, provider="apple_music", target="playlist"
    )

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "apple_music"
    provider_data = response["provider_data"]
    assert "playlist_id" in provider_data
    assert "track_count" in provider_data
    assert response["target_type"] == "playlist"
    assert provider_data["playlist_id"] == "pl.606afcbb70264d2eb2b51d8dbcfa6a12"
    assert as_int(provider_data["track_count"]) > 0
