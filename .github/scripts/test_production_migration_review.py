import importlib.util
import unittest
from pathlib import Path
from unittest.mock import patch


spec = importlib.util.spec_from_file_location(
    "migration_review", Path(__file__).with_name("production-migration-review.py")
)
review = importlib.util.module_from_spec(spec)
spec.loader.exec_module(review)


class MigrationReviewTest(unittest.TestCase):
    def test_new_risky_sql_requires_approval_but_additive_sql_does_not(self):
        plan = review.select_risky(
            {}, {"safe": b"CREATE TABLE entries(id int);", "risky": b"DROP TABLE gone;"}
        )
        self.assertEqual(list(plan), ["risky"])
        self.assertNotEqual(
            plan, review.select_risky({}, {"risky": b"DROP TABLE other;"})
        )

    def test_recovery_only_opts_in_exact_existing_migration(self):
        current = {"pending": b"DROP TABLE gone;", "history": b"DELETE FROM retired;"}
        self.assertEqual(review.select_risky(current, current), {})
        self.assertEqual(list(review.select_risky(current, current, ("pending",))), ["pending"])
        with self.assertRaises(ValueError):
            review.select_risky(current, current, ("not-present",))
        with self.assertRaises(ValueError):
            review.select_risky(current, {**current, "pending": b"DROP TABLE another;"})

    @patch.dict("os.environ", {"GITHUB_REPOSITORY": "owner/repo"})
    @patch.object(review, "api")
    @patch.object(review, "plan")
    @patch.object(review.cleanup_guard, "check", return_value=0)
    def test_authorizes_exact_staged_merge_without_environment_approval(self, check, plan, api):
        pr = {
            "number": 3, "merged_at": "now", "merge_commit_sha": "merge",
            "base": {"ref": "main", "repo": {"full_name": "owner/repo"}},
            "head": {"sha": "candidate", "ref": "dev", "repo": {"full_name": "owner/repo"}},
        }
        run = {
            "id": 1, "head_sha": "candidate", "event": "pull_request",
            "conclusion": "success", "head_repository": {"full_name": "owner/repo"},
        }
        expected = {"file": "hash"}
        plan.return_value = {"file": "different"}
        api.return_value = [pr]
        with self.assertRaisesRegex(ValueError, "do not match"):
            review.authorize("base", "merge", expected)
        plan.return_value = expected
        api.side_effect = [[pr], {"workflow_runs": [{**run, "head_sha": "older"}]}]
        with self.assertRaisesRegex(ValueError, "Required staging jobs did not pass"):
            review.authorize("base", "merge", expected)
        jobs = [
            {"name": name, "conclusion": "success"} for name in review.REQUIRED_STAGING_JOBS
        ]
        api.side_effect = [[pr], {"workflow_runs": [run]}, {"jobs": jobs[:1]}]
        with self.assertRaisesRegex(ValueError, "Required staging jobs did not pass"):
            review.authorize("base", "merge", expected)
        # Non-required PR comments may still be in flight when main is merged.
        api.side_effect = [[pr], {"workflow_runs": [{**run, "conclusion": None}]}, {
            "jobs": [*jobs, {"name": "Comment Scrapper results on release PR", "conclusion": None}]
        }]
        review.authorize("base", "merge", expected)
        check.assert_called_with("base", "merge", "main", "dev", True)
        check.return_value = 1
        api.side_effect = [[pr]]
        with self.assertRaisesRegex(ValueError, "cleanup-only policy"):
            review.authorize("base", "merge", expected)
        api.side_effect = [[]]
        with self.assertRaisesRegex(ValueError, "No unique merged"):
            review.authorize("base", "merge", expected)


if __name__ == "__main__":
    unittest.main()
