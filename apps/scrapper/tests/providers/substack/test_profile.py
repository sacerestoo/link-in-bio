import pytest

from tests.live_availability import live_metadata
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import assert_common_response

LIVE_URL = LIVE_TARGET_URLS["substack"]["profile"]
HANDLE = "astralcodexten"


@pytest.mark.live
def test_substack_profile_live_response_matches_contract(caplog):
    response = live_metadata(
        LIVE_URL, caplog=caplog, provider="substack", target="profile"
    )

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "substack"
    provider_data = response["provider_data"]
    assert "display_name" in provider_data
    assert "handle" in provider_data
    assert "profile_url" in provider_data
    assert "publications" in provider_data
    assert response["target_type"] == "profile"
    assert provider_data["handle"] == HANDLE
    assert provider_data["profile_url"] == LIVE_URL
    assert provider_data["display_name"] == "Scott Alexander"
    assert provider_data["publications"]
    assert provider_data.get("profile_image_url")
