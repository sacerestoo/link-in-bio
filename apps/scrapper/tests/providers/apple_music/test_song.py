import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import assert_common_response

LIVE_URL = LIVE_TARGET_URLS["apple_music"]["song_from_album"]
SONG_ID = "1650841513"


@pytest.mark.live
def test_apple_music_selected_album_song_live_response_matches_contract():
    response = process_metadata_request(LIVE_URL, provider="apple_music", target="song")

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "apple_music"
    provider_data = response["provider_data"]
    assert "song_id" in provider_data
    assert "song_name" in provider_data
    assert response["target_type"] == "song"
    assert provider_data["song_id"] == SONG_ID
    assert provider_data["song_name"] == "Lavender Haze"
