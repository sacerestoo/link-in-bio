import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import assert_common_response

LIVE_URL = LIVE_TARGET_URLS["ghost"]["post"]
CUSTOM_DOMAIN_URL = LIVE_TARGET_URLS["ghost"]["custom_domain_post"]


@pytest.mark.live
def test_ghost_post_live_response_matches_contract():
    response = process_metadata_request(LIVE_URL, provider="ghost", target="post")

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "ghost"
    provider_data = response["provider_data"]
    if "reading_time_minutes" in provider_data:
        assert type(provider_data["reading_time_minutes"]) is int
    assert "author_name" in provider_data
    assert "post_slug" in provider_data
    assert "published_at" in provider_data
    assert response["target_type"] == "post"
    assert provider_data["post_slug"] == "weeknote-47-landmarks"
    assert provider_data["published_at"]
    assert provider_data["author_name"]


@pytest.mark.live
def test_ghost_custom_domain_post_is_detected_after_fetch():
    response = process_metadata_request(
        CUSTOM_DOMAIN_URL, provider="generic", target="webpage"
    )

    assert_common_response(response, CUSTOM_DOMAIN_URL)
    assert response["provider"] == "ghost"
    assert response["target_type"] == "post"
    assert "post_slug" in response["provider_data"]
    assert response["provider_data"]["post_slug"]
