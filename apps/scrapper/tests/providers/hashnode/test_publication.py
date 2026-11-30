import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import (
    as_str,
    assert_common_response,
)

LIVE_URL = LIVE_TARGET_URLS["hashnode"]["publication"]


@pytest.mark.live
def test_hashnode_publication_live_response_matches_contract():
    response = process_metadata_request(
        LIVE_URL, provider="hashnode", target="publication"
    )

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "hashnode"
    provider_data = response["provider_data"]
    assert "description" in provider_data
    assert "logo_url" in provider_data
    assert "publication_name" in provider_data
    assert response["target_type"] == "publication"
    assert provider_data["publication_name"]
    assert provider_data["description"]
    assert as_str(provider_data["logo_url"]).startswith("https://")
