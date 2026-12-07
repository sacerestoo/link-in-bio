import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import assert_common_response

LIVE_URL = LIVE_TARGET_URLS["youtube_music"]["channel"]
CHANNEL_ID = "UCXZCJLdBC09xxGZ6gcdrc6A"


@pytest.mark.live
@pytest.mark.parametrize(
    ("mode", "expected_fetcher"),
    (("fetcher", "Fetcher"), ("session", "FetcherSession")),
)
def test_youtube_music_channel_live_response_matches_contract(mode, expected_fetcher):
    response = process_metadata_request(
        LIVE_URL, provider="youtube_music", target="channel", mode=mode
    )

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "youtube_music"
    assert type(response["provider_data"].get("video_count")) is int
    assert response["provider_data"].get("channel_title")
    assert response["target_type"] == "channel"
    assert response["fetcher"] == expected_fetcher
    provider_data = response["provider_data"]
    assert "channel_id" in provider_data
    assert "channel_image_url" in provider_data
    assert "subscriber_count" in provider_data
    assert "subscriber_count_approximate" in provider_data
    assert provider_data["channel_id"] == CHANNEL_ID
    assert type(provider_data["subscriber_count"]) is int
    assert provider_data["subscriber_count"] > 0
    assert provider_data["subscriber_count_approximate"] is True
    assert provider_data["channel_image_url"] == response["image_url"]
