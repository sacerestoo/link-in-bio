import pytest

from tests.live_availability import live_metadata
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import (
    as_int,
    as_str,
    assert_common_response,
)

LIVE_URL = LIVE_TARGET_URLS["x"]["profile"]


@pytest.mark.live
@pytest.mark.parametrize(
    ("mode", "expected_fetcher"),
    (("fetcher", "Fetcher"), ("session", "FetcherSession")),
)
def test_x_profile_live_response_matches_contract(mode, expected_fetcher, caplog):
    response = live_metadata(
        LIVE_URL, caplog=caplog, provider="x", target="profile", mode=mode
    )

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "x"
    assert response["is_fallback"] is False
    assert response["title"] == "OpenAI (@OpenAI) on X"
    assert response["canonical_url"] == "https://x.com/OpenAI"
    assert response["image_url"]
    provider_data = response["provider_data"]
    assert "follower_count" in provider_data
    assert response["target_type"] == "profile"
    assert response["fetcher"] == expected_fetcher
    assert type(provider_data.get("follower_count")) is int
    assert as_int(provider_data["follower_count"]) >= 0
    assert type(provider_data.get("follower_count_approximate")) is bool
    recent_posts = provider_data.get("recent_posts")
    assert isinstance(recent_posts, list) and len(recent_posts) <= 8
    assert recent_posts, "The live OpenAI profile should return recent media."
    assert all(
        isinstance(post, dict)
        and as_str(post.get("thumbnail_url")).startswith("https://pbs.twimg.com/")
        and as_str(post.get("permalink"))
        == f"https://x.com/i/status/{post.get('id_str')}"
        for post in recent_posts
    )
