"""Publish one immutable v2+ GitHub release for a successful Foundly deployment."""

import json
import os
import re
import subprocess

REPOSITORY = "sacerestoo/link-in-bio"
VERSION = re.compile(r"v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)")
SHA = re.compile(r"[a-f0-9]{40}")


def run(*args):
    return subprocess.check_output(args, text=True).strip()


def stable_tags(output):
    refs = {}
    peeled = {}
    for line in output.splitlines():
        sha, ref = line.split("\t", 1)
        tag = ref.removeprefix("refs/tags/")
        if tag.endswith("^{}"):
            peeled[tag[:-3]] = sha
        else:
            refs[tag] = sha
    tags = {}
    for tag, sha in refs.items():
        match = VERSION.fullmatch(tag)
        if match:
            version = tuple(map(int, match.groups()))
            if version >= (2, 0, 0):
                tags[version] = (tag, peeled.get(tag, sha))
    return tags


def select_release(tags, sha):
    matching = [version for version, (_, commit) in tags.items() if commit == sha]
    if len(matching) > 1:
        raise ValueError("Deployment commit already has multiple stable Foundly tags.")
    if matching:
        version = matching[0]
        return version, True
    if not tags:
        return (2, 0, 0), False
    major, minor, patch = max(tags)
    return (major, minor, patch + 1), False


def publish(sha):
    tags = stable_tags(run("git", "ls-remote", "--tags", "origin"))
    version, existing = select_release(tags, sha)
    tag = "v" + ".".join(map(str, version))
    rows = run(
        "gh", "api", "--paginate", f"repos/{REPOSITORY}/releases", "--jq",
        ".[] | {tag_name,draft,prerelease,html_url} | @json",
    )
    releases = {r["tag_name"]: r for r in map(json.loads, rows.splitlines())}
    if tag in releases:
        release = releases[tag]
        if not existing or release["draft"] or release["prerelease"]:
            raise ValueError(f"Conflicting release exists: {tag}. Review before publishing.")
        print(f"Release already published: {release['html_url']}")
        return
    if not existing:
        run(
            "gh", "api", "--method", "POST", f"repos/{REPOSITORY}/git/refs",
            "-f", f"ref=refs/tags/{tag}", "-f", f"sha={sha}",
        )
    # Check the tag points at the successful deployment before publishing.
    current = stable_tags(run("git", "ls-remote", "--tags", "origin"))
    if current.get(version) != (tag, sha):
        raise ValueError(f"Git tag does not match the deployed commit: {tag}.")

    previous = [
        v for v, (name, _) in tags.items()
        if v < version and name in releases and not releases[name]["draft"]
        and not releases[name]["prerelease"]
    ]
    if previous:
        notes = ["--generate-notes", "--notes-start-tag", tags[max(previous)][0]]
    elif version == (2, 0, 0):
        notes = [
            "--title", "Foundly v2.0.0",
            "--notes", f"First production release of Foundly v2.\n\nDeployed commit: `{sha}`.",
        ]
    else:
        notes = ["--generate-notes"]
    flag = "--latest=false" if any(v > version for v in current) else "--latest"
    print(
        run(
            "gh", "release", "create", tag, "--repo", REPOSITORY, "--verify-tag",
            flag, *notes,
        )
    )


if __name__ == "__main__":
    ref = os.environ.get("GITHUB_REF")
    sha = os.environ.get("GITHUB_SHA", "")
    if (
        os.environ.get("GITHUB_REPOSITORY") != REPOSITORY
        or ref != "refs/heads/main"
        or not SHA.fullmatch(sha)
        or run("git", "rev-parse", "HEAD") != sha
    ):
        raise SystemExit("Foundly production release must match the main checkout.")
    publish(sha)
