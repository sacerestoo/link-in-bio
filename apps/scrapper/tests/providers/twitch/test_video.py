import pytest

from tests.live_availability import live_metadata
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import assert_common_response

LIVE_URL = LIVE_TARGET_URLS["twitch"]["video"]
VIDEO_ID = "2844385157"
FETCH_MODES = (("fetcher", "Fetcher"), ("session", "FetcherSession"))


@pytest.mark.live
@pytest.mark.parametrize(("mode", "expected_fetcher"), FETCH_MODES)
def test_twitch_video_live_response_matches_contract(
    mode,
    expected_fetcher,
    twitch_credentials,
    caplog,
):
    access_token, client_id = twitch_credentials
    response = live_metadata(
        LIVE_URL,
        caplog=caplog,
        provider="twitch",
        target="video",
        mode=mode,
        access_token=access_token,
        client_id=client_id,
    )

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "twitch"
    provider_data = response["provider_data"]
    assert set(provider_data).isdisjoint(
        {
            "user_name",
            "stream_id",
            "video_type",
            "created_at",
            "published_at",
            "duration",
            "language",
            "url",
        }
    )
    assert "image_url" in provider_data
    assert "user_id" in provider_data
    assert "user_login" in provider_data
    assert "video_id" in provider_data
    assert "view_count" in provider_data
    assert response["target_type"] == "video"
    assert response["fetcher"] == expected_fetcher
    assert provider_data["video_id"] == VIDEO_ID
    assert isinstance(provider_data["user_id"], str)
    assert provider_data["user_id"]
    assert isinstance(provider_data["user_login"], str)
    assert provider_data["user_login"]
    assert type(provider_data["view_count"]) is int
    assert provider_data["view_count"] >= 0
    assert provider_data["image_url"] == response["image_url"]
