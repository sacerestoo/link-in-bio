"""Require a GitHub environment review for the exact production migration SQL."""

import argparse
import hashlib
import json
import os
import re
import subprocess
from pathlib import Path

DIRECTORY = "packages/db/src/migrations"
RECOVERY = ".github/production-migration-recovery.txt"
ENVIRONMENT = "production-migration-review"
# Keep in sync with the production migrator, which independently fails closed.
RISKY = re.compile(
    rb"\b(?:drop|truncate|delete|update|execute)\b"
    rb"|\b(?:set\s+not\s+null|alter\s+column)\b",
    re.IGNORECASE,
)
TAG = re.compile(r"[0-9]{14}_[a-z0-9_]+")


def git(*args):
    return subprocess.check_output(["git", *args])


def registered_migrations(ref):
    journal = json.loads(git("show", f"{ref}:{DIRECTORY}/meta/_journal.json"))
    tags = [entry["tag"] for entry in journal["entries"]]
    if len(set(tags)) != len(tags) or any(not TAG.fullmatch(tag) for tag in tags):
        raise ValueError("Invalid migration journal")
    return {tag: git("show", f"{ref}:{DIRECTORY}/{tag}.sql") for tag in tags}


def select_risky(base, candidate, recovery=()):
    if any(candidate.get(tag) != source for tag, source in base.items()):
        raise ValueError("Existing migration files must not be removed or edited")
    if any(tag not in base or not RISKY.search(candidate[tag]) for tag in recovery):
        raise ValueError("Recovery may only select existing risky migrations")
    return {
        tag: hashlib.sha256(source).hexdigest()
        for tag, source in candidate.items()
        if (tag not in base or tag in recovery) and RISKY.search(source)
    }


def plan(base, head):
    changed = git("diff", "--name-only", base, head, "--", RECOVERY)
    recovery = ()
    if changed and not subprocess.run(
        ["git", "cat-file", "-e", f"{head}:{RECOVERY}"], check=False, capture_output=True
    ).returncode:
        recovery = tuple(git("show", f"{head}:{RECOVERY}").decode().split())
        if any(not TAG.fullmatch(tag) for tag in recovery):
            raise ValueError("Invalid migration recovery request")
    return select_risky(registered_migrations(base), registered_migrations(head), recovery)


def api(path):
    return json.loads(subprocess.check_output(["gh", "api", path]))


def approved(reviews):
    decisions = [
        review["state"]
        for review in reviews
        if any(env["name"] == ENVIRONMENT for env in review["environments"])
    ]
    return "approved" in decisions and "rejected" not in decisions


def release_pr(pulls, repo, merge):
    matches = [
        pr
        for pr in pulls
        if pr.get("merged_at")
        and pr["merge_commit_sha"] == merge
        and pr["base"]["ref"] == "main"
        and pr["head"]["ref"] != "main"
        and pr["head"]["repo"]["full_name"] == repo
        and pr["base"]["repo"]["full_name"] == repo
    ]
    if len(matches) != 1:
        raise ValueError("No unique merged same-repository PR for this release")
    return matches[0]


def authorize(base, merge, expected):
    if not expected:
        return
    repo = os.environ["GITHUB_REPOSITORY"]
    prefix = f"repos/{repo}"
    pr = release_pr(api(f"{prefix}/commits/{merge}/pulls"), repo, merge)
    candidate = pr["head"]["sha"]
    if plan(base, candidate) != expected:
        raise ValueError("The approved migration files do not match this release")
    runs = api(
        f"{prefix}/actions/workflows/release-checks.yml/runs"
        f"?event=pull_request&head_sha={candidate}&status=success&per_page=30"
    )["workflow_runs"]
    for run in runs:
        if (
            run["head_sha"] == candidate
            and run["event"] == "pull_request"
            and run["conclusion"] == "success"
            and run["head_repository"]["full_name"] == repo
            and approved(api(f"{prefix}/actions/runs/{run['id']}/approvals"))
        ):
            print(f"Verified migration approval from PR #{pr['number']}, run {run['id']}.")
            return
    raise ValueError("No successful staging run with an approved production migration review")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("plan", "authorize"))
    parser.add_argument("base")
    parser.add_argument("head")
    args = parser.parse_args()
    migrations = plan(args.base, args.head)
    if args.mode == "plan":
        with Path(os.environ["GITHUB_STEP_SUMMARY"]).open("a") as summary:
            print("### Production migration review", file=summary)
            for tag, digest in migrations.items():
                print(f"- `{tag}.sql` · SHA-256 `{digest}`", file=summary)
            if not migrations:
                print("No risky migration changes.", file=summary)
        with Path(os.environ["GITHUB_OUTPUT"]).open("a") as output:
            print(f"required={str(bool(migrations)).lower()}", file=output)
    else:
        authorize(args.base, args.head, migrations)
        with Path(os.environ["GITHUB_ENV"]).open("a") as env:
            print(
                "FOUNDLY_VERIFIED_PRODUCTION_MIGRATION_SHA256=" + " ".join(migrations.values()),
                file=env,
            )


if __name__ == "__main__":
    main()
