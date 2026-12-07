import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import as_str, assert_common_response

LIVE_URL = LIVE_TARGET_URLS["soundcloud"]["track"]


@pytest.mark.live
@pytest.mark.parametrize(
    ("mode", "expected_fetcher"),
    (("fetcher", "Fetcher"), ("session", "FetcherSession")),
)
def test_soundcloud_track_live_response_contains_track_details(mode, expected_fetcher):
    response = process_metadata_request(
        LIVE_URL, provider="soundcloud", target="track", mode=mode
    )

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "soundcloud"
    provider_data = response["provider_data"]
    assert "artist_name" in provider_data
    assert "comment_count" in provider_data
    assert "duration_ms" in provider_data
    assert "embed" in provider_data
    assert "likes_count" in provider_data
    assert "playback_count" in provider_data
    assert "resource_id" in provider_data
    assert "resource_type" in provider_data
    assert "title" in provider_data
    assert response["target_type"] == "track"
    assert response["fetcher"] == expected_fetcher
    assert provider_data["resource_type"] == "track"
    assert provider_data["resource_id"] == "293"
    assert provider_data["title"] == "Flickermood"
    assert provider_data["artist_name"] == "Forss"
    assert type(provider_data["duration_ms"]) is int
    assert type(provider_data["playback_count"]) is int
    assert type(provider_data["likes_count"]) is int
    assert type(provider_data["comment_count"]) is int
    embed = provider_data["embed"]
    assert isinstance(embed, dict)
    assert embed.get("width") == "100%"
    assert "author_url" in embed
    assert "player_url" in embed
    assert as_str(embed["author_url"]).startswith("https://soundcloud.com/")
    assert as_str(embed["player_url"]).startswith("https://w.soundcloud.com/player/")
