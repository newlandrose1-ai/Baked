#!/usr/bin/env python3
"""Sync a Baked repository snapshot into the Manus Prompt Chain workbook.

The script deliberately does not mark Prompt Chain steps DONE. It records
observable repository evidence in a Repo Snapshot sheet and appends a run-log
entry so a human or agent can decide which gated step is actually complete.
"""
from __future__ import annotations

import argparse
import subprocess
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterable

from openpyxl import load_workbook
from openpyxl.styles import Font, PatternFill


CHECKS = (
    ("lint", ("npm", "run", "lint")),
    ("tests", ("npm", "test")),
    ("build", ("npm", "run", "build")),
)


def run(command: Iterable[str], cwd: Path, timeout: int = 240) -> tuple[bool, str]:
    try:
        result = subprocess.run(
            list(command),
            cwd=cwd,
            capture_output=True,
            text=True,
            timeout=timeout,
            check=False,
        )
    except (OSError, subprocess.TimeoutExpired) as exc:
        return False, str(exc)
    output = (result.stdout + "\n" + result.stderr).strip()
    return result.returncode == 0, output[-1200:]


def git_value(repo: Path, *args: str) -> str:
    ok, output = run(("git", *args), repo, timeout=30)
    return output if ok else f"ERROR: {output}"


def snapshot_sheet(wb, values: dict[str, str], commits: list[str], checks: dict[str, tuple[bool, str]]):
    title = "Repo Snapshot"
    if title in wb.sheetnames:
        ws = wb[title]
        ws.delete_rows(1, ws.max_row)
    else:
        ws = wb.create_sheet(title)

    ws.append(["Baked repository automation snapshot", None])
    ws.append(["Recorded UTC", values["recorded"]])
    ws.append(["Repository", values["repo"]])
    ws.append(["Branch", values["branch"]])
    ws.append(["HEAD", values["head"]])
    ws.append(["Working tree", values["working_tree"]])
    ws.append(["Remote tracking", values["tracking"]])
    ws.append([])
    ws.append(["Verification", "Status", "Evidence tail"])
    for name, (passed, evidence) in checks.items():
        ws.append([name, "PASS" if passed else "FAIL", evidence])
    ws.append([])
    ws.append(["Recent commits", None])
    for commit in commits:
        ws.append([commit, None])

    ws["A1"].font = Font(bold=True, size=14)
    for cell in ws["A9:C9"][0]:
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor="5B4636")
    ws.column_dimensions["A"].width = 24
    ws.column_dimensions["B"].width = 24
    ws.column_dimensions["C"].width = 100
    ws.freeze_panes = "A10"
    return ws


def append_run_log(wb, values: dict[str, str], checks: dict[str, tuple[bool, str]]):
    ws = wb["Run log"]
    next_row = ws.max_row + 1
    while any(ws.cell(next_row, col).value is not None for col in range(1, ws.max_column + 1)):
        next_row += 1
    passed = all(result[0] for result in checks.values())
    status = "IN_PROGRESS" if passed else "BLOCKED"
    validation = "; ".join(f"{name}={'PASS' if ok else 'FAIL'}" for name, (ok, _) in checks.items())
    ws.cell(next_row, 1, values["run_id"])
    ws.cell(next_row, 2, values["recorded"])
    ws.cell(next_row, 3, "REPO-SNAPSHOT")
    ws.cell(next_row, 4, status)
    ws.cell(next_row, 5, "Recorded repository state; prompt-chain statuses unchanged.")
    ws.cell(next_row, 6, values["head"])
    ws.cell(next_row, 7, validation)
    ws.cell(next_row, 8, "Workbook share link is still required in Control!B5 before multi-chat automation can resume.")
    ws.cell(next_row, 9, "Do not mark gated steps DONE from this snapshot alone.")
    ws.cell(next_row, 10, 1)
    return next_row


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("workbook", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--repo", type=Path, default=Path.cwd())
    args = parser.parse_args()

    recorded = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    values = {
        "recorded": recorded,
        "run_id": "RUN-" + datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S"),
        "repo": str(args.repo.resolve()),
        "branch": git_value(args.repo, "branch", "--show-current"),
        "head": git_value(args.repo, "rev-parse", "--short", "HEAD"),
        "working_tree": "CLEAN" if git_value(
            args.repo, "status", "--porcelain", "--", ".", ":!docs/Baked-game-development-automation.xlsx"
        ) == "" else "CHANGES PRESENT",
        "tracking": git_value(args.repo, "status", "--short", "--branch").splitlines()[0],
    }
    commits = git_value(args.repo, "log", "-5", "--pretty=format:%h %s").splitlines()
    checks = {name: run(command, args.repo) for name, command in CHECKS}

    wb = load_workbook(args.workbook)
    snapshot_sheet(wb, values, commits, checks)
    append_run_log(wb, values, checks)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    wb.save(args.output)
    print(f"wrote {args.output}")
    print("checks:", ", ".join(f"{name}={'PASS' if ok else 'FAIL'}" for name, (ok, _) in checks.items()))
    return 0 if all(ok for ok, _ in checks.values()) else 1


if __name__ == "__main__":
    raise SystemExit(main())
