import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import assert_common_response

LIVE_URL = LIVE_TARGET_URLS["ghost"]["publication"]
CUSTOM_DOMAIN_URL = LIVE_TARGET_URLS["ghost"]["custom_domain_publication"]


@pytest.mark.live
def test_ghost_publication_live_response_matches_contract():
    response = process_metadata_request(
        LIVE_URL, provider="ghost", target="publication"
    )

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "ghost"
    provider_data = response["provider_data"]
    assert "publication_description" in provider_data
    assert "favicon_url" in provider_data
    assert "publication_name" in provider_data
    assert response["target_type"] == "publication"
    assert provider_data["publication_name"] == "Cawstonotes"
    assert provider_data["publication_description"]


@pytest.mark.live
def test_ghost_custom_domain_publication_is_detected_after_fetch():
    response = process_metadata_request(
        CUSTOM_DOMAIN_URL, provider="generic", target="webpage"
    )

    assert_common_response(response, CUSTOM_DOMAIN_URL)
    assert response["provider"] == "ghost"
    assert response["target_type"] == "publication"
    assert "publication_name" in response["provider_data"]
    assert "generator" in response["provider_data"]
    assert response["provider_data"]["publication_name"]
    assert response["provider_data"]["generator"]
