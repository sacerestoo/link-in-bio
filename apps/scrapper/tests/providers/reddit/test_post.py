import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import assert_common_response

LIVE_URL = LIVE_TARGET_URLS["reddit"]["post"]


@pytest.mark.live
def test_reddit_post_live_response_matches_contract():
    response = process_metadata_request(LIVE_URL, provider="reddit", target="post")
    provider_data = response["provider_data"]

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "reddit"
    assert response["target_type"] == "post"
    assert provider_data["post_id"] == "1g8s7n7"
    assert provider_data["title"]
    assert provider_data["author_name"]
