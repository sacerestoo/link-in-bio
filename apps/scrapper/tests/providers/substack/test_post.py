import pytest

from tests.live_availability import live_metadata
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import (
    as_str,
    assert_common_response,
)

LIVE_URL = LIVE_TARGET_URLS["substack"]["post"]
POST_SLUG = "book-review-contest-2026-winners"


@pytest.mark.live
def test_substack_post_live_response_matches_contract(caplog):
    response = live_metadata(
        LIVE_URL, caplog=caplog, provider="substack", target="post"
    )

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "substack"
    provider_data = response["provider_data"]
    assert "authors" in provider_data
    assert "permalink" in provider_data
    assert "published_at" in provider_data
    assert "slug" in provider_data
    assert response["target_type"] == "post"
    assert as_str(provider_data.get("post_id")).isdigit()
    assert provider_data["slug"] == POST_SLUG
    assert as_str(provider_data["permalink"]).endswith(f"/p/{POST_SLUG}")
    assert provider_data["published_at"]
    assert provider_data["authors"]
