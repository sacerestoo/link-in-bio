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
    sha = os.environ["GITHUB_SHA"]
    if (
        os.environ.get("GITHUB_REPOSITORY") != REPO
        or os.environ.get("GITHUB_REF") != "refs/heads/dev"
        or not re.fullmatch(r"[0-9a-f]{40}", sha)
    ):
        raise SystemExit("Expected a Foundly dev candidate.")
    if api("git/ref/heads/dev")["object"]["sha"] != sha:
        print("A newer dev candidate superseded this test result.")
        return
    prs = api("pulls?state=open&base=main&head=sacerestoo%3Adev")
    matches = [pr for pr in prs if pr["head"]["sha"] == sha]
    if len(matches) != 1:
        print("No unique open release PR for this exact candidate.")
        return
    number = int(matches[0]["number"])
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
