"""Verify exact production migration SQL against a merged and staged release PR."""

import argparse
import hashlib
import importlib
import json
import os
import re
import subprocess
from pathlib import Path

DIRECTORY = "packages/db/src/migrations"
RECOVERY = ".github/production-migration-recovery.txt"
cleanup_guard = importlib.import_module("check-migration-column-drops")
# Keep in sync with the production migrator, which independently fails closed.
RISKY = re.compile(
    rb"\b(?:drop|truncate|delete|update|execute)\b"
    rb"|\b(?:set\s+not\s+null|alter\s+column)\b",
    re.IGNORECASE,
)
TAG = re.compile(r"[0-9]{14}_[a-z0-9_]+")
REQUIRED_STAGING_JOBS = {
    "Verify staging and migration approval",
    "Verify Scrapper Preview",
}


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


def release_pr(pulls, repo, merge):
    matches = [
        pr
        for pr in pulls
        if pr.get("merged_at")
        and pr["merge_commit_sha"] == merge
        and pr["base"]["ref"] == "main"
        and pr["head"]["ref"] == "dev"
        and pr["head"]["repo"]["full_name"] == repo
        and pr["base"]["repo"]["full_name"] == repo
    ]
    if len(matches) != 1:
        raise ValueError("No unique merged dev-to-main PR for this release")
    return matches[0]


def authorize(base, merge, expected):
    if not expected:
        return
    repo = os.environ["GITHUB_REPOSITORY"]
    prefix = f"repos/{repo}"
    pr = release_pr(api(f"{prefix}/commits/{merge}/pulls"), repo, merge)
    candidate = pr["head"]["sha"]
    if plan(base, candidate) != expected:
        raise ValueError("The merged PR migration files do not match this release")
    if cleanup_guard.check(base, merge, "main", "dev", True):
        raise ValueError("Merged release does not meet the cleanup-only policy")
    runs = api(
        f"{prefix}/actions/workflows/staging.yml/runs"
        f"?event=pull_request&head_sha={candidate}&per_page=30"
    )["workflow_runs"]
    for run in runs:
        if (
            run["head_sha"] == candidate
            and run["event"] == "pull_request"
            and run["head_repository"]["full_name"] == repo
        ):
            jobs = api(f"{prefix}/actions/runs/{run['id']}/jobs?filter=latest&per_page=100")
            passed = {job["name"] for job in jobs["jobs"] if job["conclusion"] == "success"}
            if REQUIRED_STAGING_JOBS <= passed:
                print(f"Verified merged migration SQL from PR #{pr['number']}, run {run['id']}.")
                return
    raise ValueError("Required staging jobs did not pass for the exact merged PR head")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("base")
    parser.add_argument("head")
    args = parser.parse_args()
    migrations = plan(args.base, args.head)
    authorize(args.base, args.head, migrations)
    with Path(os.environ["GITHUB_ENV"]).open("a") as env:
        print(
            "FOUNDLY_VERIFIED_PRODUCTION_MIGRATION_SHA256=" + " ".join(migrations.values()),
            file=env,
        )


if __name__ == "__main__":
    main()
