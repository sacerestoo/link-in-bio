import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import (
    as_str,
    assert_common_response,
)

LIVE_URL = LIVE_TARGET_URLS["linkedin"]["company"]


@pytest.mark.live
def test_linkedin_company_live_response_matches_contract():
    response = process_metadata_request(LIVE_URL, provider="linkedin", target="company")

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "linkedin"
    provider_data = response["provider_data"]
    assert "company_name" in provider_data
    assert "description" in provider_data
    assert "logo_url" in provider_data
    assert "organization_slug" in provider_data
    assert response["target_type"] == "company"
    assert provider_data["organization_slug"] == "microsoft"
    assert provider_data["company_name"]
    assert provider_data["description"]
    assert as_str(provider_data["logo_url"]).startswith("https://")
