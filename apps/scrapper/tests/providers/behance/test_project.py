import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import assert_common_response

LIVE_URL = LIVE_TARGET_URLS["behance"]["project"]


@pytest.mark.live
@pytest.mark.xfail(
    strict=True,
    reason="Behance returns 403 with Fetcher and Bedown's exact httpx request strategy.",
)
def test_behance_project_live_response_matches_contract():
    response = process_metadata_request(LIVE_URL, provider="behance", target="project")

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "behance"
    provider_data = response["provider_data"]
    assert "project_id" in provider_data
    assert "project_title" in provider_data
    assert response["target_type"] == "project"
    assert provider_data["project_id"] == "22230983"
    assert provider_data["project_title"]
