import pytest

from application.metadata_service import process_metadata_request
from tests.live_urls import LIVE_TARGET_URLS
from tests.response_contract import assert_common_response

LIVE_URL = LIVE_TARGET_URLS["gumroad"]["product"]


@pytest.mark.live
def test_gumroad_product_live_response_matches_contract():
    response = process_metadata_request(LIVE_URL, provider="gumroad", target="product")

    assert_common_response(response, LIVE_URL)
    assert response["provider"] == "gumroad"
    provider_data = response["provider_data"]
    assert "price" in provider_data
    assert "product_name" in provider_data
    assert "product_slug" in provider_data
    assert "seller_name" in provider_data
    assert response["target_type"] == "product"
    assert provider_data["product_slug"] == "JingsketchLighting"
    assert provider_data["product_name"]
    assert provider_data["seller_name"]
    assert provider_data["price"] is not None
