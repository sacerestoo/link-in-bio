import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import assert_common_response


@pytest.mark.live
@pytest.mark.parametrize("url", tuple(LIVE_TARGET_URLS["rss"].values()))
def test_feed_returns_public_xml_metadata(url):
    response = process_metadata_request(url, provider="rss", target="feed")
    assert_common_response(response, url)
    assert response["provider"] == "rss"
    assert response["target_type"] == "feed"
    assert response["is_fallback"] is False
    assert response["type"] == "feed"
    assert response["title"] and response["title"] != url
