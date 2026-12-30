import argparse
import json
import os
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path

MARKER = "<!-- clean-code-review -->"
SCANNER_PATH = Path(".opencode/skills/clean-code-review/scripts/check_clean_code.py")
API_VERSION = "2022-11-28"
MAX_REPORT_ROWS = 200
REQUEST_TIMEOUT_SECONDS = 30


class GitHubApiError(RuntimeError):
    pass


class GitHubClient:
    def __init__(self, repository: str, token: str) -> None:
        self.repository = repository
        self.token = token

    def request(self, method: str, path: str, payload: dict | None = None) -> object:
        url = f"https://api.github.com/repos/{self.repository}{path}"
        body = json.dumps(payload).encode("utf-8") if payload is not None else None
        headers = {
            "Accept": "application/vnd.github+json",
            "Authorization": f"Bearer {self.token}",
            "X-GitHub-Api-Version": API_VERSION,
            "User-Agent": "clean-code-review",
            "Content-Type": "application/json",
        }
        request = urllib.request.Request(url, data=body, headers=headers, method=method)
        try:
            with urllib.request.urlopen(request, timeout=REQUEST_TIMEOUT_SECONDS) as response:
                raw = response.read().decode("utf-8")
        except urllib.error.HTTPError as error:
            detail = error.read().decode("utf-8", errors="replace")
            raise GitHubApiError(f"GitHub API {method} {path} failed: {error.code} {detail}") from error
        except urllib.error.URLError as error:
            raise GitHubApiError(f"GitHub API {method} {path} failed: {error.reason}") from error
        return json.loads(raw) if raw else None

    def find_comment(self, pr_number: int) -> dict | None:
        page = 1
        while True:
            comments = self.request("GET", f"/issues/{pr_number}/comments?per_page=100&page={page}")
            if not isinstance(comments, list) or not comments:
                return None
            for comment in comments:
                if MARKER in (comment.get("body") or ""):
                    return comment
            if len(comments) < 100:
                return None
            page += 1

    def upsert_comment(self, pr_number: int, body: str) -> None:
        existing = self.find_comment(pr_number)
        if existing is not None:
            self.request("PATCH", f"/issues/comments/{existing['id']}", {"body": body})
            return
        self.request("POST", f"/issues/{pr_number}/comments", {"body": body})


def find_repo_root(start: Path) -> Path:
    result = subprocess.run(
        ["git", "-C", str(start), "rev-parse", "--show-toplevel"],
        capture_output=True,
        text=True,
        check=False,
    )
    if result.returncode != 0:
        raise RuntimeError(f"Not a git repository: {start}")
    return Path(result.stdout.strip())


def resolve_repository(repo: Path) -> str:
    repository = os.environ.get("GITHUB_REPOSITORY")
    if repository:
        return repository
    result = subprocess.run(
        ["gh", "repo", "view", "--json", "nameWithOwner", "-q", ".nameWithOwner"],
        cwd=repo,
        capture_output=True,
        text=True,
        check=False,
    )
    if result.returncode != 0 or not result.stdout.strip():
        raise RuntimeError("Cannot resolve GitHub repository; set GITHUB_REPOSITORY or run gh auth login")
    return result.stdout.strip()


def resolve_token(repo: Path) -> str:
    for variable in ("GITHUB_TOKEN", "GH_TOKEN"):
        token = os.environ.get(variable)
        if token:
            return token
    result = subprocess.run(
        ["gh", "auth", "token"],
        cwd=repo,
        capture_output=True,
        text=True,
        check=False,
    )
    if result.returncode != 0 or not result.stdout.strip():
        raise RuntimeError("GitHub token not found; set GITHUB_TOKEN or run gh auth login")
    return result.stdout.strip()


def resolve_pr_number(repo: Path, explicit: int | None) -> int:
    if explicit is not None:
        return explicit
    env_pr = os.environ.get("PR_NUMBER")
    if env_pr:
        return int(env_pr)
    result = subprocess.run(
        ["gh", "pr", "view", "--json", "number", "-q", ".number"],
        cwd=repo,
        capture_output=True,
        text=True,
        check=False,
    )
    if result.returncode != 0 or not result.stdout.strip():
        raise RuntimeError("Cannot resolve pull request number; pass --pr or set PR_NUMBER")
    return int(result.stdout.strip())


def run_scanner(repo: Path, base: str | None) -> dict:
    scanner = repo / SCANNER_PATH
    if not scanner.is_file():
        raise RuntimeError(f"Scanner not found: {scanner}")
    command = [sys.executable, str(scanner), "--repo", str(repo), "--json"]
    if base:
        command.extend(["--base", base])
    result = subprocess.run(command, capture_output=True, text=True, check=False)
    if result.returncode not in (0, 1):
        raise RuntimeError(result.stderr.strip() or "Clean Code scanner failed")
    return json.loads(result.stdout)


def escape_cell(value: str) -> str:
    return value.replace("\\", "\\\\").replace("|", "\\|").replace("\r", " ").replace("\n", " ")


def build_report(scan: dict) -> str:
    findings = scan.get("findings") or []
    files = scan.get("files") or []
    added_lines = scan.get("added_lines") or 0
    base = scan.get("base") or "working tree"
    verdict = "❌ CHANGES REQUESTED" if findings else "✅ CLEAN"
    lines = [
        MARKER,
        "",
        "## Clean Code Review",
        "",
        f"**Verdict:** {verdict}",
        "",
        f"**Base:** `{base}` · **Files:** {len(files)} · **Added lines:** {added_lines}",
        "",
    ]
    if findings:
        lines.extend(
            [
                "### Blocking findings",
                "",
                "| File | Line | Rule | Finding |",
                "| --- | ---: | --- | --- |",
            ]
        )
        for finding in findings[:MAX_REPORT_ROWS]:
            lines.append(
                f"| `{escape_cell(str(finding['file']))}` | {finding['line']} | "
                f"`{escape_cell(str(finding['rule']))}` | {escape_cell(str(finding['message']))} |"
            )
        if len(findings) > MAX_REPORT_ROWS:
            lines.extend(
                [
                    "",
                    f"...and {len(findings) - MAX_REPORT_ROWS} more findings. "
                    "Run the scanner locally for the full list.",
                ]
            )
        lines.extend(
            [
                "",
                "Fix the findings and push a new commit. The check will run again automatically and update this comment.",
            ]
        )
    else:
        lines.append("No Clean Code violations found in added or modified lines.")
    lines.extend(
        [
            "",
            "This check enforces the mechanical rules of the `clean-code-review` skill. "
            "Run the full skill locally for the semantic checklist.",
        ]
    )
    return "\n".join(lines) + "\n"


def publish_report(repo: Path, pr_number: int, body: str) -> None:
    repository = resolve_repository(repo)
    token = resolve_token(repo)
    client = GitHubClient(repository, token)
    client.upsert_comment(pr_number, body)


def resolve_body(args: argparse.Namespace, report: str) -> str:
    if not args.report_file:
        return report
    body = Path(args.report_file).read_text(encoding="utf-8")
    if MARKER not in body:
        body = f"{MARKER}\n\n{body}"
    return body


def main() -> int:
    parser = argparse.ArgumentParser(description="Run Clean Code review and optionally publish it to a GitHub pull request")
    parser.add_argument("--repo", default=".", help="Path to the repository")
    parser.add_argument("--base", default=None, help="Base ref for the diff")
    parser.add_argument("--pr", type=int, default=None, help="Pull request number")
    parser.add_argument("--publish", action="store_true", help="Create or update the pull request comment")
    parser.add_argument("--report-file", default=None, help="Markdown report to publish instead of the generated one")
    args = parser.parse_args()

    repo = find_repo_root(Path(args.repo).resolve())
    scan = run_scanner(repo, args.base)
    report = build_report(scan)
    sys.stdout.write(report)
    findings = scan.get("findings") or []
    if args.publish:
        try:
            pr_number = resolve_pr_number(repo, args.pr)
            publish_report(repo, pr_number, resolve_body(args, report))
            sys.stdout.write(f"\nPublished comment to pull request #{pr_number}.\n")
        except (RuntimeError, OSError, GitHubApiError) as error:
            sys.stderr.write(f"Failed to publish Clean Code review comment: {error}\n")
            return 2
    return 1 if findings else 0


if __name__ == "__main__":
    sys.exit(main())
