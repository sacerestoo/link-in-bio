"""Block changed Drizzle SQL containing unapproved ALTER TABLE column drops."""

import argparse
import hashlib
import os
from pathlib import Path
import re
import subprocess
import sys

MIGRATIONS = "packages/db/src/migrations"
APPROVALS = "FOUNDLY_APPROVED_COLUMN_DROP_SHA256"
# Read static SQL only. Strings, quoted identifiers, comments and dollar bodies
# cannot be mistaken for a top-level schema statement.
TOKEN = re.compile(
    r"""\s+|--[^\n]*|/\*|(?:[eE])?'|"(?:[^"]|"")*"|\$(?:[a-zA-Z_]\w*)?\$|[a-zA-Z_][\w$]*|.""",
    re.DOTALL,
)
COMMENT_MARKER = re.compile(r"/\*|\*/")
SHA256 = re.compile(r"[0-9a-f]{64}")


def sql_tokens(sql):
    pos = 0
    while match := TOKEN.match(sql, pos):
        token = match[0]
        pos = match.end()
        if token.isspace() or token.startswith("--"):
            continue
        if token == "/*":
            depth = 1
            for marker in COMMENT_MARKER.finditer(sql, pos):
                depth += 1 if marker[0] == "/*" else -1
                if depth == 0:
                    pos = marker.end()
                    break
            else:
                raise ValueError("unterminated SQL comment")
        elif token.endswith("'"):
            string = r"(?:\\.|''|[^'\\])*'" if len(token) == 2 else r"(?:''|[^'])*'"
            value = re.compile(string, re.DOTALL).match(sql, pos)
            if not value:
                raise ValueError("unterminated SQL string")
            pos = value.end()
            yield "<literal>"
        elif token.startswith("$") and token.endswith("$") and len(token) >= 2:
            end = sql.find(token, pos)
            if end < 0:
                raise ValueError("unterminated dollar-quoted SQL")
            pos = end + len(token)
            yield "<literal>"
        elif token.startswith('"'):
            yield "<identifier>"
        else:
            yield token.upper()


def statements(tokens):
    statement = []
    for token in tokens:
        if token == ";":
            yield statement
            statement = []
        else:
            statement.append(token)
    yield statement


def alter_actions(statement):
    if statement[:2] != ["ALTER", "TABLE"]:
        return
    pos = 2
    if statement[pos : pos + 2] == ["IF", "EXISTS"]:
        pos += 2
    if statement[pos : pos + 1] == ["ONLY"]:
        pos += 1
    parenthesized = statement[pos : pos + 1] == ["("]
    pos += 2 if parenthesized else 1
    while statement[pos : pos + 1] == ["."]:
        pos += 2
    if statement[pos : pos + 1] in ([")"], ["*"]):
        pos += 1
    action = []
    depth = 0
    for token in statement[pos:]:
        if token == "," and depth == 0:
            yield action
            action = []
        else:
            action.append(token)
            if token == "(":
                depth += 1
            elif token == ")":
                depth -= 1
    yield action


def has_column_drop(sql):
    return any(
        action[:1] == ["DROP"] and len(action) >= 2 and action[1] != "CONSTRAINT"
        for statement in statements(sql_tokens(sql))
        for action in alter_actions(statement)
    )


def git(*args):
    return subprocess.check_output(["git", *args])


def check(base, head, approvals):
    paths = git(
        "diff", "--name-only", "-z", "--diff-filter=ACMRT", base, head, "--", MIGRATIONS
    ).decode().split("\0")
    blocked = False
    for name in paths:
        if not name or Path(name).suffix != ".sql":
            continue
        data = git("show", f"{head}:{name}")
        if not has_column_drop(data.decode("utf-8-sig")):
            continue
        digest = hashlib.sha256(data).hexdigest()
        if digest in approvals:
            print(f"Approved column drop: {name!r} ({digest})")
            continue
        blocked = True
        print(f"Unapproved column drop: {name!r}\nSHA-256: {digest}", file=sys.stderr)
    if blocked:
        print(
            f"Keep the old column for a follow-up migration. For an approved cleanup, "
            f"a repository administrator must add the exact SHA-256 to {APPROVALS}.",
            file=sys.stderr,
        )
    return int(blocked)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base", help="base commit or ref")
    parser.add_argument("head", help="candidate commit")
    parser.add_argument("--merge-base", action="store_true")
    args = parser.parse_args()
    approvals = set(os.getenv(APPROVALS, "").split())
    if any(not SHA256.fullmatch(value) for value in approvals):
        parser.error(f"{APPROVALS} must contain only whitespace-separated SHA-256 digests")
    base = args.base
    if args.merge_base:
        base = git("merge-base", base, args.head).decode().strip()
    return check(base, args.head, approvals)


if __name__ == "__main__":
    sys.exit(main())
