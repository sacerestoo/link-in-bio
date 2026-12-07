import pytest

from tests.live_availability import live_metadata
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import (
    as_int,
    as_str,
    assert_common_response,
)

LIVE_URL = LIVE_TARGET_URLS["substack"]["feed"]


@pytest.mark.live
def test_substack_feed_live_response_matches_contract(caplog):
    response = live_metadata(
        LIVE_URL, caplog=caplog, provider="substack", target="feed"
    )

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "substack"
    provider_data = response["provider_data"]
    assert "feed_url" in provider_data
    assert "item_count" in provider_data
    assert "items" in provider_data
    assert response["target_type"] == "feed"
    assert as_str(provider_data["feed_url"]).endswith("/feed")
    assert as_int(provider_data["item_count"]) > 0
    assert provider_data["items"]
