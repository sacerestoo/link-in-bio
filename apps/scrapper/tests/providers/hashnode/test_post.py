import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import assert_common_response

LIVE_URL = LIVE_TARGET_URLS["hashnode"]["post"]


@pytest.mark.live
def test_hashnode_post_live_response_matches_contract():
    response = process_metadata_request(LIVE_URL, provider="hashnode", target="post")

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "hashnode"
    provider_data = response["provider_data"]
    assert "author_name" in provider_data
    assert "published_at" in provider_data
    assert "slug" in provider_data
    assert "title" in provider_data
    assert response["target_type"] == "post"
    assert provider_data["slug"] == "write-hashnode-post-gets-read-shared"
    assert provider_data["title"]
    assert provider_data["author_name"]
    assert provider_data["published_at"]
