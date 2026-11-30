import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import (
    as_str,
    assert_common_response,
)

LIVE_URL = LIVE_TARGET_URLS["dribbble"]["shot"]


@pytest.mark.live
@pytest.mark.xfail(
    strict=True,
    reason="Page/.json/embed/session return WAF 202; /api is 404 and v2 is 401.",
)
def test_dribbble_shot_live_response_matches_contract():
    response = process_metadata_request(LIVE_URL, provider="dribbble", target="shot")

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "dribbble"
    provider_data = response["provider_data"]
    assert "author_name" in provider_data
    assert "image_url" in provider_data
    assert "shot_id" in provider_data
    assert "title" in provider_data
    assert response["target_type"] == "shot"
    assert provider_data["shot_id"] == "25892141"
    assert provider_data["title"]
    assert provider_data["author_name"]
    assert as_str(provider_data["image_url"]).startswith("https://")
