import io
import json
import unittest
from types import SimpleNamespace
from unittest.mock import patch

from scrapper_preview import pin_preview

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
