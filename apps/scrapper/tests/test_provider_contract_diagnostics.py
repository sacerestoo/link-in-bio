import pytest

from contracts.response import ProviderDataContractError, validate_provider_data


def test_contract_diagnostic_names_the_nested_field_without_the_raw_value():
    with pytest.raises(ProviderDataContractError) as caught:
        validate_provider_data("soundcloud", {"embed": {"width": "PRIVATE"}})
    assert "embed.width: pattern constraint failed" in str(caught.value)
    assert "PRIVATE" not in str(caught.value)


def test_contract_diagnostic_disambiguates_wrong_type_and_unknown_field():
    with pytest.raises(
        ProviderDataContractError, match="video_count: expected integer, got str"
    ):
        validate_provider_data("youtube", {"video_count": "PRIVATE"})
    with pytest.raises(ProviderDataContractError, match="unsupported field extra"):
        validate_provider_data("youtube", {"extra": "PRIVATE"})
