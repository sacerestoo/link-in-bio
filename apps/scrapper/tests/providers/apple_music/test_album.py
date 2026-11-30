import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import (
    as_str,
    assert_common_response,
)

LIVE_URL = LIVE_TARGET_URLS["apple_music"]["album"]


@pytest.mark.live
def test_apple_music_album_live_response_matches_contract():
    response = process_metadata_request(
        LIVE_URL, provider="apple_music", target="album"
    )

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "apple_music"
    provider_data = response["provider_data"]
    assert "album_id" in provider_data
    assert "album_name" in provider_data
    assert response["target_type"] == "album"
    assert provider_data["album_id"] == "1713845538"
    assert "1989" in as_str(provider_data["album_name"])
