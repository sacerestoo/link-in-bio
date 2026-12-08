from types import SimpleNamespace
from unittest.mock import MagicMock
from urllib.error import HTTPError

import pytest

import preview_endpoint as preview

SHA = "a" * 40
HOST = "scrapper-example-kinmongsang.vercel.app"


def test_resolves_only_pinned_commit(monkeypatch):
    preview.resolve_preview.cache_clear()
    opener = MagicMock()
    alias = opener.open.return_value.__enter__.return_value
    alias.headers = {
        "X-Foundly-Scrapper-Deployment": HOST,
        preview.REVISION_HEADER: SHA,
    }
    monkeypatch.setattr(preview, "build_opener", lambda _handler: opener)
    try:
        assert preview.resolve_preview(SHA) == (f"https://{HOST}/api/metadata", SHA)
        assert [call.args[0].full_url for call in opener.open.call_args_list] == [
            preview.PREVIEW_URL,
            f"https://{HOST}/api/metadata",
        ]
    finally:
        preview.resolve_preview.cache_clear()


@pytest.mark.parametrize(
    ("status", "revision", "accepted"),
    [(400, SHA, True), (401, SHA, False), (400, "b" * 40, False)],
)
def test_authentication_preflight_requires_expected_response(
    monkeypatch, status, revision, accepted
):
    def open_request(request, *, timeout):
        assert request.get_method() == "POST"
        assert request.get_header("Authorization") == "Bearer shared"
        raise HTTPError(
            request.full_url, status, "test", {preview.REVISION_HEADER: revision}, None
        )

    monkeypatch.setattr(
        preview, "build_opener", lambda _handler: SimpleNamespace(open=open_request)
    )
    url = f"https://{HOST}/api/metadata"
    if accepted:
        preview.verify_credentials(url, SHA, "shared")
    else:
        with pytest.raises(RuntimeError, match="Preview rejected"):
            preview.verify_credentials(url, SHA, "shared")


def test_reuses_older_preview_only_after_input_and_revision_checks(monkeypatch):
    old = "b" * 40
    preview.resolve_preview.cache_clear()
    opener = MagicMock()
    response = opener.open.return_value.__enter__.return_value
    response.headers = {
        "X-Foundly-Scrapper-Deployment": HOST,
        preview.REVISION_HEADER: old,
    }
    monkeypatch.setattr(preview, "build_opener", lambda _handler: opener)
    monkeypatch.setattr(preview, "sleep", lambda _seconds: None)
    equivalent = MagicMock(return_value=True)
    monkeypatch.setattr(preview, "equivalent_inputs", equivalent)
    try:
        with pytest.raises(RuntimeError, match="Could not find"):
            preview.resolve_preview(SHA)
        equivalent.assert_not_called()
        assert preview.resolve_preview(SHA, allow_reuse=True) == (
            f"https://{HOST}/api/metadata",
            old,
        )
        equivalent.assert_called_once_with(old, SHA)
        preview.resolve_preview.cache_clear()
        equivalent.return_value = False
        with pytest.raises(RuntimeError, match="Could not find"):
            preview.resolve_preview(SHA, allow_reuse=True)
    finally:
        preview.resolve_preview.cache_clear()


@pytest.mark.parametrize("unchanged", [True, False])
def test_release_allows_reuse_only_for_unchanged_inputs(monkeypatch, unchanged):
    base = "c" * 40
    comparing = MagicMock(return_value=unchanged)
    resolve = MagicMock(return_value=(f"https://{HOST}/api/metadata", SHA))
    monkeypatch.setattr(preview, "equivalent_inputs", comparing)
    monkeypatch.setattr(preview, "resolve_preview", resolve)
    try:
        preview.preview_for_release(SHA, base)
        comparing.assert_called_once_with(base, SHA)
        resolve.assert_called_once_with(SHA, allow_reuse=unchanged)
    finally:
        preview.preview_for_release.cache_clear()
