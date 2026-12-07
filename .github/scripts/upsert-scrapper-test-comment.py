"""Update the Actions result comment on the matching dev-to-main PR."""

import json
import os
import re
import subprocess

REPO = "sacerestoo/link-in-bio"
MARKER = "<!-- foundly-scrapper-test-result -->"


def api(path):
    result = subprocess.run(
        ["gh", "api", f"repos/{REPO}/{path}"],
        check=True,
        stdout=subprocess.PIPE,
        text=True,
    )
    return json.loads(result.stdout)


def write_comment(path, method, body):
    subprocess.run(
        ["gh", "api", f"repos/{REPO}/{path}", "--method", method, "--input", "-"],
        input=json.dumps({"body": body}),
        stdout=subprocess.DEVNULL,
        check=True,
        text=True,
    )


def main():
    sha = os.environ.get("CANDIDATE_SHA", "")
    pr_number = os.environ.get("RELEASE_PR_NUMBER", "")
    if (
        os.environ.get("GITHUB_REPOSITORY") != REPO
        or os.environ.get("GITHUB_EVENT_NAME") != "pull_request"
        or not re.fullmatch(r"[1-9][0-9]*", pr_number)
        or os.environ.get("GITHUB_REF") != f"refs/pull/{pr_number}/merge"
        or not re.fullmatch(r"[0-9a-f]{40}", sha)
    ):
        raise SystemExit("Expected a Foundly dev-to-main pull request.")
    if api("git/ref/heads/dev")["object"]["sha"] != sha:
        print("A newer dev candidate superseded this test result.")
        return
    number = int(pr_number)
    pr = api(f"pulls/{number}")
    head, base = pr["head"], pr["base"]
    if (
        pr["state"] != "open"
        or head["sha"] != sha
        or head["ref"] != "dev"
        or (head["repo"] or {}).get("full_name") != REPO
        or base["ref"] != "main"
        or (base["repo"] or {}).get("full_name") != REPO
    ):
        print("This pull request no longer matches the candidate.")
        return
    comments = api(f"issues/{number}/comments?per_page=100")
    existing = next(
        (
            c
            for c in comments
            if c["user"]["login"] == "github-actions[bot]"
            and (c["body"] or "").startswith(MARKER)
        ),
        None,
    )
    body = MARKER + "\n" + os.environ["SCRAPPER_TEST_REPORT"]
    if existing:
        if existing["body"] != body:
            write_comment(f"issues/comments/{int(existing['id'])}", "PATCH", body)
    else:
        write_comment(f"issues/{number}/comments", "POST", body)
    print(f"Updated Scrapper test results on PR #{number}.")


if __name__ == "__main__":
    main()
