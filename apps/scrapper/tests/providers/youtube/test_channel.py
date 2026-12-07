import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import (
    as_str,
    assert_common_response,
)

LIVE_URL = LIVE_TARGET_URLS["youtube"]["channel"]
CHANNEL_ID = "UCXZCJLdBC09xxGZ6gcdrc6A"


@pytest.mark.live
@pytest.mark.parametrize(
    ("mode", "expected_fetcher"),
    (("fetcher", "Fetcher"), ("session", "FetcherSession")),
)
@pytest.mark.parametrize(
    "live_url", (LIVE_URL, LIVE_TARGET_URLS["youtube"]["reported_channel"])
)
def test_youtube_channel_live_response_matches_contract(
    mode, expected_fetcher, live_url
):
    response = process_metadata_request(
        live_url, provider="youtube", target="channel", mode=mode
    )

    assert_common_response(response, live_url)
    assert response["provider"] == "youtube"
    provider_data = response["provider_data"]
    assert "channel_id" in provider_data
    assert "channel_image_url" in provider_data
    assert "channel_title" in provider_data
    assert "subscriber_count" in provider_data
    assert response["target_type"] == "channel"
    assert response["fetcher"] == expected_fetcher
    assert response["is_fallback"] is False
    assert as_str(provider_data["channel_id"]).startswith("UC")
    if live_url == LIVE_URL:
        assert provider_data["channel_id"] == CHANNEL_ID
    assert type(provider_data.get("video_count")) is int
    assert isinstance(provider_data["channel_title"], str)
    assert provider_data["channel_title"]
    assert type(provider_data["subscriber_count"]) is int
    assert provider_data["subscriber_count"] > 0
    assert as_str(provider_data["channel_image_url"]).startswith("https://")
