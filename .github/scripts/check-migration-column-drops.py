"""Keep direct SQL drops out of ordinary changes and require a cleanup-only PR."""

import argparse
from pathlib import Path
import re
import subprocess
import sys

MIGRATIONS = "packages/db/src/migrations"
SCHEMA = "packages/db/src/schema"
# Read static SQL only. Strings, quoted identifiers, comments and dollar bodies
# cannot be mistaken for a top-level schema statement.
TOKEN = re.compile(
    r"""\s+|--[^\n]*|/\*|(?:[eE])?'|"(?:[^"]|"")*"|\$(?:[a-zA-Z_]\w*)?\$|[a-zA-Z_][\w$]*|.""",
    re.DOTALL,
)
COMMENT_MARKER = re.compile(r"/\*|\*/")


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


def is_cleanup_sql(sql):
    return has_column_drop(sql) or any(
        statement[:2] == ["DROP", "TABLE"] or statement[:1] == ["TRUNCATE"]
        for statement in statements(sql_tokens(sql))
    )


def check(base, head, base_ref="", head_ref="", same_repository=False):
    paths = git("diff", "--name-only", "--no-renames", "-z", base, head).decode().split("\0")
    paths = [name for name in paths if name]
    sql_paths = git(
        "diff", "--name-only", "-z", "--no-renames", "--diff-filter=AMT",
        base, head, "--", MIGRATIONS
    ).decode().split("\0")
    drops = [
        name for name in sql_paths
        if Path(name).suffix == ".sql"
        and is_cleanup_sql(git("show", f"{head}:{name}").decode("utf-8-sig"))
    ]
    if not drops:
        return 0
    valid_route = same_repository and (
        (base_ref == "dev" and head_ref.startswith("cleanup/"))
        or (base_ref == "main" and head_ref == "dev")
    )
    if valid_route and all(name.startswith((MIGRATIONS + "/", SCHEMA + "/")) for name in paths):
        print("Cleanup-only migration PR: " + ", ".join(drops))
        return 0
    print(
        "Keep direct drops out of ordinary PRs. Use a same-repository cleanup/* → dev PR "
        "and a separate dev → main release containing only DB schema/migration files. "
        "Blocked SQL: " + ", ".join(drops),
        file=sys.stderr,
    )
    return 1


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base", help="base commit or ref")
    parser.add_argument("head", help="candidate commit")
    parser.add_argument("--merge-base", action="store_true")
    parser.add_argument("--base-ref", default="")
    parser.add_argument("--head-ref", default="")
    parser.add_argument("--same-repository", choices=("true", "false"), default="false")
    args = parser.parse_args()
    base = args.base
    if args.merge_base:
        base = git("merge-base", base, args.head).decode().strip()
    return check(base, args.head, args.base_ref, args.head_ref, args.same_repository == "true")


if __name__ == "__main__":
    sys.exit(main())
