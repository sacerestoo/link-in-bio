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
