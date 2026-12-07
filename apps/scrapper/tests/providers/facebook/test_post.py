import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import assert_common_response

LIVE_URL = LIVE_TARGET_URLS["facebook"]["post"]
POST_ID = "1700684364760266"


@pytest.mark.live
def test_facebook_post_live_response_matches_contract():
    response = process_metadata_request(LIVE_URL, provider="facebook", target="post")

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "facebook"
    provider_data = response["provider_data"]
    assert response["target_type"] == "post"
    assert "available" in provider_data
    assert type(provider_data["available"]) is bool
    if not provider_data["available"]:
        assert provider_data == {"available": False, "permalink": LIVE_URL}
        assert response["title"] == "Facebook post"
        return
    assert "author_image_url" in provider_data
    assert "author_name" in provider_data
    assert "author_url" in provider_data
    assert "available" in provider_data
    assert "comment_count" in provider_data
    assert "created_at" in provider_data
    assert "like_count" in provider_data
    assert "post_id" in provider_data
    assert "reaction_count" in provider_data
    assert "share_count" in provider_data
    assert "text" in provider_data
    assert "text_excerpt" in provider_data
    assert response["target_type"] == "post"
    assert provider_data["available"] is True
    assert provider_data["post_id"] == POST_ID
    assert provider_data["author_name"]
    author_url = provider_data["author_url"]
    assert isinstance(author_url, str) and author_url.startswith(
        "https://www.facebook.com/"
    )
    author_image_url = provider_data["author_image_url"]
    assert isinstance(author_image_url, str) and author_image_url.startswith("https://")
    assert provider_data["text"]
    assert isinstance(provider_data["text_excerpt"], str)
    assert len(provider_data["text_excerpt"]) <= 280
    assert provider_data["created_at"]
    assert type(provider_data["like_count"]) is int
    assert type(provider_data["reaction_count"]) is int
    assert provider_data["like_count"] <= provider_data["reaction_count"]
    assert type(provider_data["comment_count"]) is int
    assert type(provider_data["share_count"]) is int
    image_url = response["image_url"]
    assert isinstance(image_url, str) and image_url.startswith("https://")
