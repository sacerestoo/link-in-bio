import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import (
    as_str,
    assert_common_response,
)

LIVE_URL = LIVE_TARGET_URLS["pinterest"]["short_link"]


@pytest.mark.live
def test_pinterest_short_link_live_response_matches_contract():
    response = process_metadata_request(
        LIVE_URL, provider="pinterest", target="short_link"
    )

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "pinterest"
    provider_data = response["provider_data"]
    assert "resolved_url" in provider_data
    assert "title" in provider_data
    assert response["target_type"] == "short_link"
    assert as_str(provider_data["resolved_url"]).startswith(
        "https://www.pinterest.com/"
    )
    assert provider_data["title"]
