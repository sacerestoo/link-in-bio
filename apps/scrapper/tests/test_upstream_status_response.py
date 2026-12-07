import io
import json

import api.metadata as metadata_api
from contracts.errors import UpstreamResponseError


def test_rejected_provider_token_is_reported_as_424_with_upstream_status(
    monkeypatch,
):
    # A 502 would be replaced by Cloudflare's own error page before the Server
    # reads X-Upstream-Status, so the Server could never retry with a new token.
    monkeypatch.setenv("SCRAPPER_API_TOKEN", "test-token")

    def reject(*_args, **_kwargs):
        raise UpstreamResponseError(401)

    monkeypatch.setattr(metadata_api, "process_metadata_request", reject)
    body = json.dumps(
        {"url": "https://www.twitch.tv/twitch", "provider": "twitch"}
    ).encode()
    status_lines: list[str] = []
    sent_headers: dict[str, str] = {}

    def start_response(status: str, headers: list[tuple[str, str]]) -> None:
        status_lines.append(status)
        sent_headers.update(headers)

    response = metadata_api.handler(
        {
            "REQUEST_METHOD": "POST",
            "HTTP_AUTHORIZATION": "Bearer test-token",
            "CONTENT_TYPE": "application/json",
            "CONTENT_LENGTH": str(len(body)),
            "wsgi.input": io.BytesIO(body),
        },
        start_response,
    )

    assert status_lines[0].startswith("424")
    assert sent_headers["X-Upstream-Status"] == "401"
    assert json.loads(b"".join(response))["target_status"] == 401


def test_health_response_reports_deployed_git_revision(monkeypatch):
    revision = "a" * 40
    monkeypatch.setenv("VERCEL_GIT_COMMIT_SHA", revision)
    observed = {}

    def receive(status: str, headers: list[tuple[str, str]]) -> None:
        observed["status"] = status
        observed.update(headers)

    _ = metadata_api.handler({"REQUEST_METHOD": "GET"}, receive)

    assert observed["status"] == "200 OK"
    assert observed["X-Foundly-Scrapper-Revision"] == revision
