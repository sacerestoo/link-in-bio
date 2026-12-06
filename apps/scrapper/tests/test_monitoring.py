import io
import json
from contextlib import ExitStack

import pytest
import sentry_sdk
from sentry_sdk.envelope import Envelope
from sentry_sdk.transport import Transport

import api.metadata as metadata_api
from api.monitoring import configure_sentry


def test_missing_dsn_does_not_initialize_sentry(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.delenv("SENTRY_DSN", raising=False)

    def unexpected_init(*args, **kwargs):
        pytest.fail("Sentry must not start without a DSN")

    monkeypatch.setattr(sentry_sdk, "init", unexpected_init)
    configure_sentry()


def test_metadata_failure_sends_scrubbed_event_and_log(
    monkeypatch: pytest.MonkeyPatch,
):
    envelopes: list[Envelope] = []

    class CaptureTransport(Transport):
        def capture_envelope(self, envelope: Envelope) -> None:
            envelopes.append(envelope)

    original_init = sentry_sdk.init
    monkeypatch.setenv("SENTRY_DSN", "https://public@example.invalid/1")
    monkeypatch.delenv("SENTRY_ENVIRONMENT", raising=False)
    monkeypatch.delenv("VERCEL_TARGET_ENV", raising=False)
    monkeypatch.setenv("VERCEL_ENV", "preview")
    monkeypatch.setenv("VERCEL_GIT_COMMIT_SHA", "test-sha")
    monkeypatch.setenv("SCRAPPER_API_TOKEN", "test-request-credential")

    def fail(*args, **kwargs):
        raise RuntimeError("hidden-exception-credential")

    monkeypatch.setattr(metadata_api, "process_metadata_request", fail)
    statuses: list[str] = []

    def start_response(status: str, _headers: list[tuple[str, str]]) -> None:
        statuses.append(status)

    body = json.dumps(
        {"url": "https://example.com/private-request-url", "provider": "generic"}
    ).encode()
    with ExitStack() as stack:

        def in_memory_init(**kwargs) -> None:
            stack.enter_context(original_init(transport=CaptureTransport, **kwargs))

        monkeypatch.setattr(sentry_sdk, "init", in_memory_init)
        configure_sentry()
        response = metadata_api.handler(
            {
                "REQUEST_METHOD": "POST",
                "HTTP_AUTHORIZATION": "Bearer test-request-credential",
                "CONTENT_TYPE": "application/json",
                "CONTENT_LENGTH": str(len(body)),
                "wsgi.input": io.BytesIO(body),
            },
            start_response,
        )

    assert statuses[0].startswith("502")
    assert "hidden-exception-credential" not in b"".join(response).decode()
    event = next(event for env in envelopes if (event := env.get_event()) is not None)
    assert event.get("environment") == "staging"
    assert event.get("release") == "foundly-scrapper@test-sha"
    assert event.get("exception", {}).get("values", [])[0].get("type") == "RuntimeError"
    assert any(item.type == "log" for env in envelopes for item in env.items)
    serialized = b"\n".join(env.serialize() for env in envelopes)
    for private in (
        b"test-request-credential",
        b"hidden-exception-credential",
        b"private-request-url",
    ):
        assert private not in serialized


@pytest.mark.parametrize(
    ("token", "probe", "length", "status"),
    [
        ("bad", "50fe8694-06d8-4a82-9289-ecd53709acce", "0", "401"),
        ("test-token", "not-a-uuid", "0", "400"),
        ("test-token", "50fe8694-06d8-4a82-9289-ecd53709acce", "12", "400"),
    ],
)
def test_sentry_probe_rejects_unauthorized_or_invalid_requests(
    monkeypatch: pytest.MonkeyPatch,
    token: str,
    probe: str,
    length: str,
    status: str,
):
    monkeypatch.setenv("SCRAPPER_API_TOKEN", "test-token")

    def unexpected_call(*args, **kwargs):
        pytest.fail("An invalid probe must not report telemetry or fetch metadata")

    monkeypatch.setattr(metadata_api, "report_probe", unexpected_call)
    monkeypatch.setattr(metadata_api, "process_metadata_request", unexpected_call)
    statuses: list[str] = []

    def start_response(value: str, _headers: list[tuple[str, str]]) -> None:
        statuses.append(value)

    metadata_api.handler(
        {
            "REQUEST_METHOD": "POST",
            "HTTP_AUTHORIZATION": f"Bearer {token}",
            "HTTP_X_FOUNDLY_PROBE_ID": probe,
            "CONTENT_LENGTH": length,
        },
        start_response,
    )

    assert statuses[0].startswith(status)


def test_sentry_probe_emits_static_log_without_extracting(
    monkeypatch: pytest.MonkeyPatch,
):
    probe_id = "50fe8694-06d8-4a82-9289-ecd53709acce"
    release = "foundly-scrapper@" + "a" * 40
    envelopes: list[Envelope] = []

    class CaptureTransport(Transport):
        def capture_envelope(self, envelope: Envelope) -> None:
            envelopes.append(envelope)

    monkeypatch.setenv("SCRAPPER_API_TOKEN", "hidden-request-token")

    def unexpected_fetch(*args, **kwargs):
        pytest.fail("A probe must not fetch metadata")

    monkeypatch.setattr(metadata_api, "process_metadata_request", unexpected_fetch)
    statuses: list[str] = []

    response_headers: dict[str, str] = {}

    def start_response(status: str, headers: list[tuple[str, str]]) -> None:
        statuses.append(status)
        response_headers.update(headers)

    with sentry_sdk.init(
        dsn="https://public@example.invalid/1",
        environment="production",
        release=release,
        default_integrations=False,
        enable_logs=True,
        transport=CaptureTransport,
    ):
        response = metadata_api.handler(
            {
                "REQUEST_METHOD": "POST",
                "HTTP_AUTHORIZATION": "Bearer hidden-request-token",
                "HTTP_X_FOUNDLY_PROBE_ID": probe_id,
                "CONTENT_LENGTH": "0",
            },
            start_response,
        )

    assert response == []
    assert statuses == ["204 No Content"]
    assert response_headers["X-Foundly-Release"] == release
    assert any(item.type == "log" for env in envelopes for item in env.items)
    data = b"\n".join(env.serialize() for env in envelopes)
    assert b"Foundly deployment verification" in data
    assert b"probe_id" in data
    assert probe_id.encode() in data
    assert b"hidden-request-token" not in data
