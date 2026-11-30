import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import (
    as_int,
    assert_common_response,
)

LIVE_URL = LIVE_TARGET_URLS["medium"]["author"]


@pytest.mark.live
def test_medium_author_live_response_matches_contract():
    response = process_metadata_request(LIVE_URL, provider="medium", target="author")

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "medium"
    provider_data = response["provider_data"]
    assert "handle" in provider_data
    assert "story_count" in provider_data
    assert response["target_type"] == "author"
    assert provider_data["handle"] == "levelsio"
    assert as_int(provider_data["story_count"]) > 0
