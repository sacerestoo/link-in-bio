import pytest

from tests.live_availability import live_metadata
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import (
    as_str,
    assert_common_response,
)

LIVE_URL = LIVE_TARGET_URLS["threads"]["profile"]
USERNAME = "threads"


@pytest.mark.live
def test_threads_profile_live_response_matches_contract(caplog):
    response = live_metadata(
        LIVE_URL, caplog=caplog, provider="threads", target="profile"
    )

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "threads"
    provider_data = response["provider_data"]
    assert "follower_count" in provider_data
    assert "follower_count_approximate" in provider_data
    assert "profile_url" in provider_data
    assert "username" in provider_data
    assert response["target_type"] == "profile"
    assert provider_data["username"] == USERNAME
    assert as_str(provider_data["profile_url"]).startswith("https://www.threads.com/")
    assert type(provider_data["follower_count"]) is int
    assert type(provider_data["follower_count_approximate"]) is bool
