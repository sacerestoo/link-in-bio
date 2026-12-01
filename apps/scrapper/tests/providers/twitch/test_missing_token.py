import application.metadata_service as metadata_service
from application.metadata_service import process_metadata_request


def test_twitch_without_access_token_returns_fallback_metadata(monkeypatch):
    url = "https://www.twitch.tv/twitch"
    monkeypatch.setattr(metadata_service, "validate_public_url", lambda value: value)

    response = process_metadata_request(
        url, provider="twitch", target="profile", client_id="client-id"
    )

    assert response["is_fallback"] is True
    assert response["http_status"] == 200
    assert response["title"] == url
