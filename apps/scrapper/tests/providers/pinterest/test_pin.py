import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import assert_common_response

LIVE_URL = LIVE_TARGET_URLS["pinterest"]["pin"]


@pytest.mark.live
def test_pinterest_pin_live_response_matches_contract():
    response = process_metadata_request(LIVE_URL, provider="pinterest", target="pin")

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "pinterest"
    provider_data = response["provider_data"]
    assert "pin_id" in provider_data
    assert "title" in provider_data
    assert response["target_type"] == "pin"
    assert provider_data["pin_id"] == "99360735500167749"
    assert provider_data["title"]
