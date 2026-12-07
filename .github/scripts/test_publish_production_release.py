import importlib.util
import json
from pathlib import Path
import unittest
from unittest.mock import patch

SPEC = importlib.util.spec_from_file_location(
    "publish_production_release", Path(__file__).with_name("publish-production-release.py")
)
release = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(release)
SHA = "a" * 40
OTHER_SHA = "b" * 40


class ProductionReleaseTests(unittest.TestCase):
    def test_starts_at_v2_ignoring_v1_and_prereleases(self):
        tags = release.stable_tags(
            f"{OTHER_SHA}\trefs/tags/v1.21.6\n{OTHER_SHA}\trefs/tags/v2.0.0-rc.1"
        )
        self.assertEqual(release.select_release(tags, SHA), ((2, 0, 0), False))

    def test_numeric_patch_bump_and_annotated_commit(self):
        tags = release.stable_tags(
            f"{OTHER_SHA}\trefs/tags/v2.0.9\n{OTHER_SHA}\trefs/tags/v2.0.10\n"
            f"{SHA}\trefs/tags/v2.0.10^{{}}"
        )
        self.assertEqual(release.select_release(tags, SHA), ((2, 0, 10), True))
        self.assertEqual(release.select_release(tags, "c" * 40), ((2, 0, 11), False))

    def test_creates_exact_ref_and_checks_it_before_release(self):
        tag_ref = f"{SHA}\trefs/tags/v2.0.0"
        with patch.object(release, "run", side_effect=["", "", "{}", tag_ref, "release"]) as run:
            release.publish(SHA)
        commands = [entry.args for entry in run.call_args_list]
        self.assertIn(f"sha={SHA}", commands[2])
        self.assertIn("--verify-tag", commands[4])
        self.assertEqual(commands[4][:4], ("gh", "release", "create", "v2.0.0"))

    def test_retry_repairs_unpublished_tag_and_skips_completed_tag(self):
        tag_ref = f"{SHA}\trefs/tags/v2.0.0"
        with patch.object(release, "run", side_effect=[tag_ref, "", tag_ref, "release"]) as run:
            release.publish(SHA)
            self.assertNotIn("POST", [arg for entry in run.call_args_list for arg in entry.args])
        existing = json.dumps({
            "tag_name": "v2.0.0", "draft": False, "prerelease": False, "html_url": "release"
        })
        with patch.object(release, "run", side_effect=[tag_ref, existing]) as run:
            release.publish(SHA)
            self.assertEqual(run.call_count, 2)

    def test_ref_mismatch_aborts_before_publishing(self):
        with patch.object(release, "run", side_effect=["", "", "{}", f"{OTHER_SHA}\trefs/tags/v2.0.0"]) as run:
            with self.assertRaisesRegex(ValueError, "does not match"):
                release.publish(SHA)
            self.assertEqual(run.call_count, 4)


if __name__ == "__main__":
    unittest.main()
