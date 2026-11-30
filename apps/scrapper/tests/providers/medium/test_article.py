import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import assert_common_response

LIVE_URL = LIVE_TARGET_URLS["medium"]["article"]
ARTICLE_SLUG = "how-technology-is-shaping-our-future-the-story-of-a-few-corporations-and-billions-of-self-employed-102ef5d70cf2"


@pytest.mark.live
def test_medium_article_live_response_matches_contract():
    response = process_metadata_request(LIVE_URL, provider="medium", target="article")

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "medium"
    provider_data = response["provider_data"]
    assert "author_name" in provider_data
    assert "published_at" in provider_data
    assert "slug" in provider_data
    assert response["target_type"] == "article"
    assert provider_data["slug"] == ARTICLE_SLUG
    assert provider_data["author_name"]
    assert provider_data["published_at"]
