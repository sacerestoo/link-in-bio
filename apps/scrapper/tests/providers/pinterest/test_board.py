import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import (
    as_str,
    assert_common_response,
)

LIVE_URL = LIVE_TARGET_URLS["pinterest"]["board"]


@pytest.mark.live
def test_pinterest_board_live_response_matches_contract():
    response = process_metadata_request(LIVE_URL, provider="pinterest", target="board")

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "pinterest"
    provider_data = response["provider_data"]
    assert "author_url" in provider_data
    assert "title" in provider_data
    assert response["target_type"] == "board"
    assert provider_data["title"] == "Fashion"
    assert as_str(provider_data["author_url"]).endswith("/pinterest/")
