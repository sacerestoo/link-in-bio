import importlib.util
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from xml.etree import ElementTree

SPEC = importlib.util.spec_from_file_location(
    "scrapper_report", Path(__file__).with_name("report-scrapper-tests.py")
)
assert SPEC and SPEC.loader
report = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(report)


class ReportScrapperTests(unittest.TestCase):
    def test_pr_report_shows_only_full_live_suite(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "live.xml").write_text(
                '<testsuite><testcase classname="tests.providers.youtube.test_channel" '
                'name="test_channel"><failure>Invalid provider_data for youtube: '
                "video_count: expected integer, got str</failure></testcase></testsuite>"
            )
            with patch.dict(
                "os.environ",
                {
                    "SCRAPPER_REPORT_DIR": directory,
                    "CANDIDATE_SHA": "a" * 40,
                    "GITHUB_RUN_ID": "1",
                    "LIVE_OUTCOME": "failure",
                    "GITHUB_OUTPUT": str(root / "output"),
                    "GITHUB_STEP_SUMMARY": str(root / "summary"),
                },
            ):
                report.main()
            body = (root / "output").read_text()
            self.assertIn("| 전체 live 테스트 (Preview HTTP) | **실패** |", body)
            self.assertIn(
                "| `youtube/channel` | 실패 | video_count: expected integer, got str |",
                body,
            )
            self.assertNotIn("#### Vercel Preview HTTP", body)

    def test_live_report_does_not_copy_the_response(self):
        case = ElementTree.fromstring("<testcase name='test_channel' />")
        failure = ElementTree.Element("failure")
        failure.text = "ProviderDataContractError: Invalid provider_data for youtube: video_count: expected integer, got str\noriginal-value=PRIVATE"
        detail = report.live_failure_detail(case, failure)
        self.assertEqual(detail, "video_count: expected integer, got str")
        self.assertNotIn("PRIVATE", detail)

    def test_missing_field_is_named_without_copying_mapping(self):
        case = ElementTree.fromstring("<testcase name='test_channel' />")
        failure = ElementTree.Element(
            "failure",
            message="AssertionError: assert 'video_count' in {'token': 'PRIVATE'}",
        )
        detail = report.live_failure_detail(case, failure)
        self.assertIn("video_count", detail)
        self.assertNotIn("PRIVATE", detail)


if __name__ == "__main__":
    unittest.main()
