import argparse
import json
import subprocess
import sys
from pathlib import Path

MARKER = "<!-- clean-code-review -->"
GH_FIELDS = "number,url,headRefName,baseRefName,state,isDraft,comments"


class CommandError(RuntimeError):
    pass


def find_repo_root(start: Path) -> Path:
    result = subprocess.run(
        ["git", "-C", str(start), "rev-parse", "--show-toplevel"],
        capture_output=True,
        text=True,
        check=False,
    )
    if result.returncode != 0 or not result.stdout.strip():
        raise CommandError(f"Not a git repository: {start}")
    return Path(result.stdout.strip())


def run_gh(repo: Path, arguments: list[str]) -> str:
    result = subprocess.run(
        ["gh", *arguments],
        cwd=repo,
        capture_output=True,
        text=True,
        check=False,
    )
    if result.returncode != 0:
        detail = result.stderr.strip() or result.stdout.strip() or "gh command failed"
        raise CommandError(detail)
    return result.stdout


def load_pull_request(repo: Path, pr_number: int | None) -> dict[str, object]:
    arguments = ["pr", "view"]
    if pr_number is not None:
        arguments.append(str(pr_number))
    arguments.extend(["--json", GH_FIELDS])
    raw = run_gh(repo, arguments)
    parsed = json.loads(raw)
    if not isinstance(parsed, dict):
        raise CommandError("Unexpected response from gh pr view")
    return parsed


def find_latest_comment(comments: object) -> dict[str, object] | None:
    if not isinstance(comments, list):
        return None
    matches = [
        comment
        for comment in comments
        if isinstance(comment, dict) and MARKER in str(comment.get("body") or "")
    ]
    if not matches:
        return None
    return max(
        matches,
        key=lambda comment: (
            str(comment.get("updatedAt") or comment.get("createdAt") or ""),
            str(comment.get("id") or ""),
        ),
    )


def author_login(comment: dict[str, object]) -> str | None:
    author = comment.get("author")
    if isinstance(author, dict):
        login = author.get("login")
        return str(login) if login else None
    return None


def format_comment(comment: dict[str, object] | None) -> dict[str, object] | None:
    if comment is None:
        return None
    return {
        "id": comment.get("id"),
        "url": comment.get("url"),
        "author": author_login(comment),
        "createdAt": comment.get("createdAt"),
        "updatedAt": comment.get("updatedAt"),
        "body": comment.get("body") or "",
    }


def build_payload(pull_request: dict[str, object]) -> dict[str, object]:
    comment = find_latest_comment(pull_request.get("comments"))
    return {
        "number": pull_request.get("number"),
        "url": pull_request.get("url"),
        "headRefName": pull_request.get("headRefName"),
        "baseRefName": pull_request.get("baseRefName"),
        "state": pull_request.get("state"),
        "isDraft": pull_request.get("isDraft"),
        "comment": format_comment(comment),
    }


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Read the latest clean-code-review comment from a GitHub pull request"
    )
    parser.add_argument("--repo", default=".", help="Path to the repository")
    parser.add_argument("--pr", type=int, default=None, help="Pull request number")
    arguments = parser.parse_args()

    try:
        repo = find_repo_root(Path(arguments.repo).resolve())
        pull_request = load_pull_request(repo, arguments.pr)
        payload = build_payload(pull_request)
    except (CommandError, json.JSONDecodeError) as error:
        sys.stderr.write(f"Failed to read clean code review comment: {error}\n")
        return 1

    sys.stdout.write(json.dumps(payload, ensure_ascii=False, indent=2) + "\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
