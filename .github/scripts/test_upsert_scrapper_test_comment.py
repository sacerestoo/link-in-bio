import importlib.util
import unittest
from pathlib import Path
from unittest.mock import patch

SPEC = importlib.util.spec_from_file_location(
    "upsert_scrapper_test_comment",
    Path(__file__).with_name("upsert-scrapper-test-comment.py"),
)
assert SPEC and SPEC.loader
report = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(report)

SHA = "a" * 40
MERGE_SHA = "b" * 40
ENV = {
    "GITHUB_REPOSITORY": report.REPO,
    "GITHUB_EVENT_NAME": "pull_request",
    "GITHUB_REF": "refs/pull/177/merge",
    "GITHUB_SHA": MERGE_SHA,
    "RELEASE_PR_NUMBER": "177",
    "CANDIDATE_SHA": SHA,
    "SCRAPPER_TEST_REPORT": "Scrapper result",
}


def release_pr(head_sha=SHA, head_repo=report.REPO, state="open"):
    return {
        "state": state,
        "head": {"sha": head_sha, "ref": "dev", "repo": {"full_name": head_repo}},
        "base": {"ref": "main", "repo": {"full_name": report.REPO}},
    }


class UpsertScrapperTestCommentTests(unittest.TestCase):
    def test_updates_comment_on_exact_pr_using_head_not_merge_sha(self):
        responses = [
            {"object": {"sha": SHA}},
            release_pr(),
            [{"id": 93, "user": {"login": "github-actions[bot]"}, "body": report.MARKER}],
        ]
        with (
            patch.dict("os.environ", ENV, clear=True),
            patch.object(report, "api", side_effect=responses) as api,
            patch.object(report, "write_comment") as write,
        ):
            report.main()

        self.assertEqual([call.args[0] for call in api.call_args_list], [
            "git/ref/heads/dev", "pulls/177", "issues/177/comments?per_page=100",
        ])
        write.assert_called_once_with(
            "issues/comments/93", "PATCH", f"{report.MARKER}\nScrapper result",
        )

    def test_never_writes_for_stale_closed_or_fork_pr(self):
        candidates = [
            release_pr(head_sha=MERGE_SHA),
            release_pr(head_repo="a-fork/link-in-bio"),
            release_pr(state="closed"),
        ]
        for pr in candidates:
            with (
                self.subTest(pr=pr),
                patch.dict("os.environ", ENV, clear=True),
                patch.object(report, "api", side_effect=[{"object": {"sha": SHA}}, pr]),
                patch.object(report, "write_comment") as write,
            ):
                report.main()
                write.assert_not_called()

    def test_ignores_superseded_dev_head_before_reading_pr(self):
        with (
            patch.dict("os.environ", ENV, clear=True),
            patch.object(report, "api", return_value={"object": {"sha": MERGE_SHA}}) as api,
            patch.object(report, "write_comment") as write,
        ):
            report.main()

        api.assert_called_once_with("git/ref/heads/dev")
        write.assert_not_called()

    def test_ref_must_match_the_same_pull_request_number(self):
        with (
            patch.dict("os.environ", {**ENV, "GITHUB_REF": "refs/pull/178/merge"}, clear=True),
            patch.object(report, "api") as api,
            self.assertRaises(SystemExit),
        ):
            report.main()

        api.assert_not_called()
