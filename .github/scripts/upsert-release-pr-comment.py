"""Update an Actions comment on the matching dev-to-main PR."""

import argparse
import json
import os
import re
import subprocess

REPO = "sacerestoo/link-in-bio"
SCRAPPER_MARKER = "<!-- foundly-scrapper-test-result -->"
STAGING_MARKER = "<!-- foundly-staging-deployment -->"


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


def main(kind):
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
        print("A newer dev candidate superseded this result.")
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
    if kind == "staging":
        marker = STAGING_MARKER
        message = (
            "### Cloudflare 스테이징 배포 완료\n\n"
            "[스테이징 열기](https://staging.foundly.cc)"
            f" · 배포 커밋: `{sha[:7]}`\n\n"
            "공유 스테이징 주소라 다음 배포에서 내용이 바뀔 수 있어요."
        )
    else:
        marker = SCRAPPER_MARKER
        message = os.environ["SCRAPPER_TEST_REPORT"]
    comments = api(f"issues/{number}/comments?per_page=100")
    existing = next(
        (
            c
            for c in comments
            if c["user"]["login"] == "github-actions[bot]"
            and (c["body"] or "").startswith(marker)
        ),
        None,
    )
    body = marker + "\n" + message
    if existing:
        if existing["body"] != body:
            write_comment(f"issues/comments/{int(existing['id'])}", "PATCH", body)
    else:
        write_comment(f"issues/{number}/comments", "POST", body)
    print(f"Updated the {kind} comment on PR #{number}.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("kind", choices=("scrapper", "staging"))
    main(parser.parse_args().kind)
