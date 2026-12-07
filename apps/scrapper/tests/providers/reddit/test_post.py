import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import assert_common_response

LIVE_URL = LIVE_TARGET_URLS["reddit"]["post"]


@pytest.mark.live
def test_reddit_post_live_response_matches_contract():
    response = process_metadata_request(LIVE_URL, provider="reddit", target="post")

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "reddit"
    provider_data = response["provider_data"]
    assert "author_name" in provider_data
    assert "post_id" in provider_data
    assert "title" in provider_data
    assert response["target_type"] == "post"
    assert provider_data["post_id"] == "145bram"
    assert provider_data.get("subreddit") == "reddit"
    assert provider_data.get("permalink")
    if "width" in provider_data:
        assert type(provider_data["width"]) is int
    if "height" in provider_data:
        assert type(provider_data["height"]) is int
    assert provider_data["title"]
    assert provider_data["author_name"]
