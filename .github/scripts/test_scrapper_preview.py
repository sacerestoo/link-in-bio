import io
import json
import os
import unittest
from email.message import Message
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import patch
from urllib.error import HTTPError

from scrapper_preview import main, pin_preview, verify_preview_auth

SHA = "a" * 40
DEPLOYMENT = "scrapper-123abc-kinmongsang.vercel.app"
PR_ALIAS = "scrapper-git-feature-kinmongsang.vercel.app"


def _comment(author="vercel[bot]", url=PR_ALIAS):
    return {
        "user": {"login": author, "type": "Bot"},
        "body": f"[Preview](https://{url})",
    }


class _Response(io.BytesIO):
    def __init__(self, data=b"", headers=None):
        super().__init__(data)
        self.headers = headers or {}


class ScrapperPreviewTest(unittest.TestCase):
    def test_pins_revision_using_only_the_vercel_bot_comment(self):
        seen = []

        def open_url(request, timeout):
            seen.append((request.full_url, request.get_header("Authorization")))
            if request.full_url.startswith("https://api.github.com/"):
                return _Response(
                    json.dumps(
                        [
                            _comment(
                                author="another[bot]",
                                url="scrapper-git-other-kinmongsang.vercel.app",
                            ),
                            _comment(
                                url="scrapper-git-unverified-kinmongsang.vercel.app.example.com"
                            ),
                            _comment(),
                        ]
                    ).encode()
                )
            return _Response(
                headers={
                    "X-Foundly-Scrapper-Revision": SHA,
                    "X-Foundly-Scrapper-Deployment": DEPLOYMENT,
                }
            )

        with patch(
            "scrapper_preview.build_opener", return_value=SimpleNamespace(open=open_url)
        ):
            self.assertEqual(
                pin_preview("sacerestoo/link-in-bio", "181", SHA, "github-token"),
                f"https://{DEPLOYMENT}/api/metadata",
            )
        self.assertEqual(
            seen,
            [
                (
                    "https://api.github.com/repos/sacerestoo/link-in-bio/issues/181/comments?per_page=100",
                    "Bearer github-token",
                ),
                (f"https://{PR_ALIAS}/api/metadata", None),
                (f"https://{DEPLOYMENT}/api/metadata", None),
            ],
        )

    def test_does_not_follow_an_unexpected_deployment_host(self):
        called = []

        def open_url(request, timeout):
            called.append(request.full_url)
            if request.full_url.startswith("https://api.github.com/"):
                return _Response(json.dumps([_comment()]).encode())
            return _Response(
                headers={
                    "X-Foundly-Scrapper-Revision": SHA,
                    "X-Foundly-Scrapper-Deployment": f"{DEPLOYMENT}.example.com",
                }
            )

        with (
            patch(
                "scrapper_preview.build_opener",
                return_value=SimpleNamespace(open=open_url),
            ),
            patch("scrapper_preview.monotonic", side_effect=[0, 1, 2, 3, 4, 6]),
            patch("scrapper_preview.sleep"),
            self.assertRaisesRegex(RuntimeError, "last observed aaaaaaaaaaaa"),
        ):
            pin_preview(
                "sacerestoo/link-in-bio", "181", SHA, "github-token", wait_seconds=5
            )
        self.assertEqual(len(called), 2)

    def test_auth_sends_an_empty_request_only_to_the_pinned_endpoint(self):
        endpoint = f"https://{DEPLOYMENT}/api/metadata"

        def open_url(request, timeout):
            self.assertEqual(request.full_url, endpoint)
            self.assertEqual(request.get_method(), "POST")
            self.assertEqual(request.data, b"{}")
            self.assertEqual(
                request.get_header("Authorization"), "Bearer preview-token"
            )
            raise HTTPError(endpoint, 400, "Bad Request", Message(), None)

        with patch(
            "scrapper_preview.build_opener", return_value=SimpleNamespace(open=open_url)
        ):
            verify_preview_auth(endpoint, "preview-token")

    def test_auth_refuses_an_untrusted_host_and_a_missing_token(self):
        with patch("scrapper_preview.build_opener") as opener:
            with self.assertRaisesRegex(RuntimeError, "unverified Preview host"):
                verify_preview_auth(
                    f"https://{DEPLOYMENT}.example.com/api/metadata", "token"
                )
            with self.assertRaisesRegex(RuntimeError, "Missing or invalid"):
                verify_preview_auth(f"https://{DEPLOYMENT}/api/metadata", "")
            opener.assert_not_called()

    def test_auth_reports_wrong_or_missing_preview_tokens(self):
        endpoint = f"https://{DEPLOYMENT}/api/metadata"
        for code, message in [
            (401, "does not match"),
            (503, "missing SCRAPPER_API_TOKEN"),
        ]:
            with (
                self.subTest(code=code),
                patch("scrapper_preview.build_opener") as opener,
                self.assertRaisesRegex(RuntimeError, message),
            ):
                opener.return_value.open.side_effect = HTTPError(
                    endpoint, code, "Rejected", Message(), None
                )
                verify_preview_auth(endpoint, "preview-token")

    def test_cli_writes_only_the_authenticated_endpoint(self):
        endpoint = f"https://{DEPLOYMENT}/api/metadata"
        with TemporaryDirectory() as temp_dir:
            output = Path(temp_dir) / "output"
            env = {
                "GITHUB_REPOSITORY": "sacerestoo/link-in-bio",
                "RELEASE_PR_NUMBER": "181",
                "GITHUB_SHA": SHA,
                "GH_TOKEN": "github-token",
                "SCRAPPER_PREVIEW_API_TOKEN": "preview-token",
                "GITHUB_OUTPUT": str(output),
            }
            with (
                patch.dict(os.environ, env, clear=True),
                patch("scrapper_preview.pin_preview", return_value=endpoint) as pin,
                patch("scrapper_preview.verify_preview_auth") as verify,
            ):
                main()
            pin.assert_called_once_with(
                "sacerestoo/link-in-bio", "181", SHA, "github-token"
            )
            verify.assert_called_once_with(endpoint, "preview-token")
            self.assertEqual(output.read_text(encoding="utf-8"), f"url={endpoint}\n")
