"""Open or update the single dev -> main PR from the actual Git range."""

import html
import json
import os
from pathlib import Path
import re
import subprocess

REPO = "sacerestoo/link-in-bio"
BEGIN = "<!-- foundly-staging-generated:start -->"
END = "<!-- foundly-staging-generated:end -->"
TEMPLATE = Path(".github/pull_request_template.md")
DOMAIN = "https://staging.foundly.cc"


def run(*args, input_text=None):
    return subprocess.run(
        args, input=input_text, check=True, text=True, stdout=subprocess.PIPE
    ).stdout


def api(method, path, payload=None):
    args = ["gh", "api", "--method", method, path]
    if payload is not None:
        args.extend(("--input", "-"))
    return json.loads(run(*args, input_text=None if payload is None else json.dumps(payload)))


def safe(text):
    """Render repository content as text, never as instructions or mentions."""
    return html.escape(text.replace("@", "＠").replace("`", "'"))


def generated(base, head):
    history = run("git", "log", "--no-merges", "--reverse", "--format=%H%x09%s", f"{base}..{head}")
    changes = []
    for row in history.splitlines():
        sha, subject = row.split("\t", 1)
        changes.append(f"- [`{sha[:8]}`](https://github.com/{REPO}/commit/{sha}) `{safe(subject)}`")
    paths = run("git", "diff", "--name-only", f"{base}...{head}").splitlines()
    touched = sorted({"/".join(p.split("/")[:2]) for p in paths})
    if touched:
        changes.append("\n변경 영역: " + ", ".join(f"`{safe(p)}`" for p in touched))

    tests = [
        f"1. [스테이징]({DOMAIN})과 `/v1/health`를 연다. 기대: 화면이 표시되고 API가 200을 반환한다.",
        "2. 위 변경점에 해당하는 기능을 PR 작성자가 확인한다. 기대: 변경 의도대로 동작하고 기존 흐름이 유지된다.",
    ]
    if any(p.startswith("apps/web/") for p in paths):
        tests.append("3. 변경한 화면을 열고 이동·새로고침한다. 기대: 화면과 조작이 깨지지 않는다.")
    if any(p.startswith(("apps/server/", "packages/db/")) for p in paths):
        tests.append(f"{len(tests) + 1}. 변경한 API 흐름을 테스트 계정·데이터로 확인한다. 기대: 응답과 저장 결과가 맞고 운영 데이터는 변하지 않는다.")

    scripts = [p for p in paths if p.startswith("packages/db/src/migrations/") and p.endswith(".sql")]
    if scripts:
        patch = run("git", "diff", "--unified=0", f"{base}...{head}", "--", *scripts)
        added = "\n".join(line[1:] for line in patch.splitlines() if line.startswith("+") and not line.startswith("+++"))
        needs_review = re.search(r"\b(DROP|TRUNCATE|DELETE|UPDATE)\b", added, flags=re.I)
        migration = [
            *(f"- `{safe(p)}`" for p in scripts),
            "- 스테이징에 새 마이그레이션만 적용됐는지, 기존 데이터 및 이전 앱 버전과 호환되는지 확인한다.",
            "- 실패 시 운영 배포를 진행하지 않는다. 스테이징에 남은 변경은 다음 검증 전에 정리한다. 운영 DB를 초기화하거나 dev/staging 데이터를 복사하지 않는다.",
        ]
        if needs_review:
            migration.append("- **자동 검토 필요 표시:** 데이터 변경 또는 제거 구문이 감지됐다. SQL과 영향 범위를 직접 확인하고 운영 적용 전 복구 지점을 확인한다.")
    else:
        migration = ["- 변경된 Drizzle SQL 파일 없음. 스키마를 바꿨다면 마이그레이션 파일 누락 여부를 확인한다."]

    template = TEMPLATE.read_text()
    section, _, manual = template.partition("## 수동 검증 기록")
    for key, value in {
        "{{CHANGES}}": "\n".join(changes) or "- 커밋 제목 없음. 변경 파일을 직접 확인한다.",
        "{{TESTS}}": "\n".join(tests),
        "{{MIGRATIONS}}": "\n".join(migration),
    }.items():
        section = section.replace(f"<!-- {key} -->", value)
    run_url = f"https://github.com/{REPO}/actions/runs/{os.environ['GITHUB_RUN_ID']}"
    section = (
        f"{BEGIN}\n[스테이징 검사·배포 실행]({run_url}): `{head}` · 기본 브랜치: `{base}`\n\n"
        + section.rstrip()
        + f"\n{END}"
    )
    return section, "\n\n## 수동 검증 기록" + manual


def main():
    head = os.environ.get("GITHUB_SHA", "")
    if os.environ.get("GITHUB_REPOSITORY") != REPO or os.environ.get("GITHUB_REF") != "refs/heads/dev" or not re.fullmatch(r"[0-9a-f]{40}", head):
        raise SystemExit("Expected a push to Foundly dev.")
    branch = api("GET", f"repos/{REPO}/git/ref/heads/dev")
    if branch["object"]["sha"] != head:
        print("A newer dev push superseded this candidate.")
        return
    base = run("git", "rev-parse", "origin/main").strip()
    if run("git", "diff", "--name-only", base, head).strip() == "":
        print("No release changes.")
        return
    section, manual = generated(base, head)
    owner = REPO.split("/")[0]
    prs = api("GET", f"repos/{REPO}/pulls?state=open&base=main&head={owner}%3Adev")
    if len(prs) > 1:
        raise SystemExit("More than one matching release PR; refusing to select one.")
    if prs:
        pr = prs[0]
        original = pr["body"] or ""
        if original.count(BEGIN) == original.count(END) == 1 and original.index(BEGIN) < original.index(END):
            body = original[:original.index(BEGIN)] + section + original[original.index(END) + len(END):]
        elif BEGIN in original or END in original:
            raise SystemExit("Malformed generated markers; refusing to overwrite PR body.")
        else:
            body = original.rstrip() + "\n\n" + section
        if body != original:
            pr = api("PATCH", f"repos/{REPO}/pulls/{pr['number']}", {"body": body})
    else:
        pr = api("POST", f"repos/{REPO}/pulls", {
            "title": "Foundly: dev → main", "head": "dev", "base": "main", "draft": True,
            "body": section + manual,
        })
    print(pr["html_url"])


if __name__ == "__main__":
    main()
