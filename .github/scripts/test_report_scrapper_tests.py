import importlib.util
import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree

SPEC = importlib.util.spec_from_file_location(
    "scrapper_report", Path(__file__).with_name("report-scrapper-tests.py")
)
assert SPEC and SPEC.loader
report = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(report)


class ReportScrapperTests(unittest.TestCase):
    def test_preview_table_contains_case_and_diagnostic(self):
        with TemporaryDirectory() as directory:
            file = Path(directory, "preview.json")
            file.write_text(
                json.dumps(
                    [
                        [
                            "youtube",
                            "channel",
                            "fail",
                            "video_count: expected integer, got str",
                        ]
                    ]
                )
            )
            self.assertEqual(
                report.preview_lines(file),
                [
                    "| `youtube/channel` | 실패 | video_count: expected integer, got str |"
                ],
            )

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
