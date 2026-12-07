import pytest

from tests.live_availability import live_metadata
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import (
    as_int,
    assert_common_response,
)

LIVE_URL = LIVE_TARGET_URLS["x"]["profile"]


@pytest.mark.live
@pytest.mark.parametrize(
    ("mode", "expected_fetcher"),
    (("fetcher", "Fetcher"), ("session", "FetcherSession")),
)
def test_x_profile_live_response_matches_contract(mode, expected_fetcher, caplog):
    response = live_metadata(
        LIVE_URL, caplog=caplog, provider="x", target="profile", mode=mode
    )

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "x"
    provider_data = response["provider_data"]
    assert "follower_count" in provider_data
    assert response["target_type"] == "profile"
    assert response["fetcher"] == expected_fetcher
    assert type(provider_data.get("follower_count")) is int
    assert as_int(provider_data["follower_count"]) >= 0
    assert type(provider_data.get("follower_count_approximate")) is bool
