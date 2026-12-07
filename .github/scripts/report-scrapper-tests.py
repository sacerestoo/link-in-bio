"""Publish a sanitized Scrapper test table to step output and the run summary."""

import json
import os
import re
from collections import Counter, defaultdict
from pathlib import Path
from xml.etree import ElementTree

SAFE_LABEL = re.compile(r"[a-z0-9_]+")
SAFE_DETAIL = re.compile(r"[^a-zA-Z0-9_ .,:;/()+-]+")
CONTRACT_ERROR = re.compile(
    r"Invalid provider_data for [a-z_]+: ([a-zA-Z0-9_ .,:;/()+-]+)"
)
MISSING_FIELD = re.compile(
    r"(?:KeyError: [\"']|AssertionError: assert [\"'])([a-zA-Z0-9_]+)[\"']"
)
TYPE_FIELD = re.compile(
    r"""type\(provider_data(?:\.get\(["']|\[["'])([a-zA-Z0-9_]+)["'](?:\)|\])\) is (int|str|bool|float|dict|list)"""
)
UPSTREAM_SKIP = re.compile(
    r"Upstream verification unavailable: [a-z_]+/[a-z_]+ \((\d{3})\)"
)


def preview_lines(path):
    if not path.is_file():
        return []
    lines = []
    for row in json.loads(path.read_text()):
        if not isinstance(row, list) or len(row) != 4:
            continue
        provider, target, result, detail = row
        if (
            isinstance(provider, str)
            and isinstance(target, str)
            and SAFE_LABEL.fullmatch(provider)
            and SAFE_LABEL.fullmatch(target)
            and result in ("pass", "fail")
            and isinstance(detail, str)
        ):
            lines.append(
                f"| `{provider}/{target}` | {'통과' if result == 'pass' else '실패'} | {SAFE_DETAIL.sub('', detail)[:180]} |"
            )
    return lines


def live_failure_detail(case, failure):
    raw = (failure.get("message") or "") + "\n" + (failure.text or "")
    if match := CONTRACT_ERROR.search(raw):
        return match[1].strip()[:180]
    if match := MISSING_FIELD.search(raw):
        return f"`{match[1]}` 누락 또는 기대 값 없음"
    if match := TYPE_FIELD.search(raw):
        return f"`{match[1]}` 타입 불일치: {match[2]} 기대"
    name = case.get("name", "").split("[", 1)[0]
    return (
        f"`{name}` 검증 실패 (Actions 로그 참조)"
        if SAFE_LABEL.fullmatch(name)
        else "검증 실패 (Actions 로그 참조)"
    )


def live_lines(path):
    if not path.is_file():
        return [], []
    cases = defaultdict(Counter)
    details = []
    for case in ElementTree.parse(path).iter("testcase"):
        parts = case.get("classname", "").split(".")
        provider = (
            parts[2]
            if parts[:2] == ["tests", "providers"] and len(parts) > 2
            else "other"
        )
        target = parts[-1].removeprefix("test_") if len(parts) > 3 else "other"
        if not SAFE_LABEL.fullmatch(provider) or not SAFE_LABEL.fullmatch(target):
            continue
        skip = case.find("skipped")
        failure = case.find("failure")
        if failure is None:
            failure = case.find("error")
        if failure is not None:
            result = "fail"
            details.append(
                f"| `{provider}/{target}` | 실패 | {live_failure_detail(case, failure)} |"
            )
        elif skip is not None:
            result = "xfail" if skip.get("type") == "pytest.xfail" else "skip"
            if match := UPSTREAM_SKIP.search(skip.get("message", "")):
                details.append(
                    f"| `{provider}/{target}` | 검증 불가 | 공급자 HTTP {match[1]} 또는 접근 제한 |"
                )
        else:
            result = "pass"
        cases[provider][result] += 1
    rows = [
        f"| `{provider}` | {count['pass']} | {count['fail']} | {count['skip']} | {count['xfail']} |"
        for provider, count in sorted(cases.items())
    ]
    return rows, list(dict.fromkeys(details))[:60]


def main():
    reports = Path(os.environ["SCRAPPER_REPORT_DIR"])
    sha = os.environ["GITHUB_SHA"]
    if not re.fullmatch(r"[0-9a-f]{40}", sha):
        raise SystemExit("Invalid candidate revision.")
    run = int(os.environ["GITHUB_RUN_ID"])
    step_status = {
        "success": "통과",
        "failure": "실패",
        "skipped": "실행 안 됨",
        "cancelled": "취소",
    }
    preview = step_status.get(os.environ.get("PREVIEW_OUTCOME"), "결과 없음")
    live = step_status.get(os.environ.get("LIVE_OUTCOME"), "결과 없음")
    live_rows, failures = live_lines(reports / "live.xml")
    body = "\n".join(
        [
            "### Scrapper 테스트 결과",
            f"커밋 `{sha[:12]}` · [Actions 실행](https://github.com/sacerestoo/link-in-bio/actions/runs/{run})",
            "",
            "| 단계 | 결과 |",
            "|---|---|",
            f"| Vercel Preview HTTP | **{preview}** |",
            f"| 전체 live 테스트 (Preview HTTP) | **{live}** |",
            "",
            "#### Vercel Preview HTTP",
            "| Provider / URL 유형 | 결과 | 원인 |",
            "|---|---|---|",
            *(
                preview_lines(reports / "preview.json")
                or ["| 세부 결과 없음 | — | Actions 로그 참조 |"]
            ),
            "",
            "#### 전체 live 테스트 (Preview HTTP)",
            "| Provider | 통과 | 실패 | 건너뜀 | 예상 실패 |",
            "|---|---:|---:|---:|---:|",
            *(live_rows or ["| 세부 결과 없음 | — | — | — | — |"]),
            "",
            "#### Live 실패·검증 불가 상세",
            "| Provider / URL 유형 | 결과 | 원인 |",
            "|---|---|---|",
            *(failures or ["| — | — | 보고할 실패·접근 제한 없음 |"]),
        ]
    )
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as handle:
        handle.write(f"body<<FOUNDLY_REPORT_END\n{body}\nFOUNDLY_REPORT_END\n")
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as handle:
        handle.write(body + "\n")


if __name__ == "__main__":
    main()
