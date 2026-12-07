import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import as_str, assert_common_response

LIVE_URL = LIVE_TARGET_URLS["twitch"]["profile"]
PROFILES = (
    (LIVE_URL, "twitch"),
    (LIVE_TARGET_URLS["twitch"]["reported_profile"], "auddk_77"),
)
FETCH_MODES = (("fetcher", "Fetcher"), ("session", "FetcherSession"))


@pytest.mark.live
@pytest.mark.parametrize(("mode", "expected_fetcher"), FETCH_MODES)
@pytest.mark.parametrize(("live_url", "login"), PROFILES)
def test_twitch_profile_live_response_matches_contract(
    mode,
    expected_fetcher,
    twitch_credentials,
    live_url,
    login,
):
    access_token, client_id = twitch_credentials
    response = process_metadata_request(
        live_url,
        provider="twitch",
        target="profile",
        mode=mode,
        access_token=access_token,
        client_id=client_id,
    )

    assert_common_response(response, live_url)
    assert response["provider"] == "twitch"
    provider_data = response["provider_data"]
    assert set(provider_data).isdisjoint(
        {
            "broadcaster_type",
            "created_at",
            "offline_image_url",
        }
    )
    assert "follower_count" in provider_data
    assert "image_url" in provider_data
    assert "login" in provider_data
    assert "user_id" in provider_data
    assert response["target_type"] == "profile"
    assert response["fetcher"] == expected_fetcher
    assert provider_data["login"] == login
    assert isinstance(provider_data["user_id"], str)
    assert provider_data["user_id"]
    assert type(provider_data["follower_count"]) is int
    assert provider_data["follower_count"] >= 0
    assert provider_data["image_url"] == response["image_url"]
    assert as_str(response["image_url"]).startswith("https://")
