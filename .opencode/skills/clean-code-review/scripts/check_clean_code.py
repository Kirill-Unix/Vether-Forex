#!/usr/bin/env python3
import argparse
import ast
import io
import json
import re
import subprocess
import sys
import tokenize
from collections import defaultdict
from pathlib import Path

CODE_EXTENSIONS = {".py", ".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".vue", ".css", ".scss", ".html"}
IGNORED_PARTS = {".git", ".opencode", "node_modules", "dist", "build", "__pycache__", ".venv", "venv", "coverage", ".pytest_cache"}


def run_git(repo, *args):
    return subprocess.run(["git", "-C", str(repo), *args], capture_output=True, text=True)


def in_scope(path):
    parts = Path(path).parts
    if any(part in IGNORED_PARTS for part in parts):
        return False
    return Path(path).suffix.lower() in CODE_EXTENSIONS


def resolve_base(repo, requested):
    if requested:
        check = run_git(repo, "rev-parse", "--verify", "--quiet", f"{requested}^{{commit}}")
        if check.returncode != 0:
            raise SystemExit(f"Base ref not found: {requested}")
        return requested
    for candidate in ("origin/dev", "dev", "origin/main", "main"):
        check = run_git(repo, "rev-parse", "--verify", "--quiet", f"{candidate}^{{commit}}")
        if check.returncode == 0:
            return candidate
    return None


def merge_ranges(ranges):
    merged = []
    for start, end in sorted(ranges):
        if merged and start <= merged[-1][1] + 1:
            merged[-1] = (merged[-1][0], max(merged[-1][1], end))
        else:
            merged.append((start, end))
    return merged


def parse_diff_ranges(diff_text, target):
    current = None
    hunk = re.compile(r"^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@")
    for line in diff_text.splitlines():
        if line.startswith("diff --git "):
            current = None
            continue
        if line.startswith("+++ "):
            path = line[4:].split("\t", 1)[0].strip()
            if path == "/dev/null":
                current = None
            else:
                if path.startswith("b/"):
                    path = path[2:]
                current = path
            continue
        if line.startswith("@@ ") and current:
            match = hunk.match(line)
            if not match:
                continue
            start = int(match.group(1))
            count = int(match.group(2)) if match.group(2) is not None else 1
            if count > 0:
                target[current].append((start, start + count - 1))


def collect_ranges(repo, base):
    ranges = defaultdict(list)
    if base:
        merge_base = run_git(repo, "merge-base", base, "HEAD")
        if merge_base.returncode == 0:
            committed = run_git(
                repo,
                "diff",
                "--unified=0",
                "--no-color",
                "--no-ext-diff",
                "--diff-filter=ACMR",
                f"{base}...HEAD",
                "--",
            )
            if committed.returncode == 0:
                parse_diff_ranges(committed.stdout, ranges)
    working = run_git(
        repo,
        "diff",
        "--unified=0",
        "--no-color",
        "--no-ext-diff",
        "--diff-filter=ACMR",
        "HEAD",
        "--",
    )
    if working.returncode == 0:
        parse_diff_ranges(working.stdout, ranges)
    untracked = run_git(repo, "ls-files", "--others", "--exclude-standard")
    if untracked.returncode == 0:
        for rel in untracked.stdout.splitlines():
            rel = rel.strip()
            if not rel or not in_scope(rel):
                continue
            file_path = repo / rel
            try:
                data = file_path.read_bytes()
            except OSError:
                continue
            if b"\x00" in data:
                continue
            text = data.decode("utf-8", errors="replace")
            line_count = len(text.splitlines())
            ranges[rel].append((1, line_count if line_count else 1))
    return {rel: merge_ranges(items) for rel, items in ranges.items() if in_scope(rel)}


def add_finding(findings, rel, line, rule, message):
    key = (rel, line, rule)
    if key not in findings:
        findings[key] = message


def report_range(findings, rel, added, start, end, rule, message):
    hit = [line for line in range(start, end + 1) if line in added]
    if hit:
        add_finding(findings, rel, hit[0], rule, message)


def scan_python(rel, text, added, findings):
    comment_lines = set()
    doc_lines = set()
    try:
        tokens = tokenize.generate_tokens(io.StringIO(text).readline)
        for token in tokens:
            if token.type == tokenize.COMMENT:
                start, end = token.start[0], token.end[0]
                for line in range(start, end + 1):
                    comment_lines.add(line)
                snippet = token.string.strip()[:80]
                report_range(findings, rel, added, start, end, "no-comments", f"Comment in code: {snippet}")
    except (tokenize.TokenError, IndentationError, SyntaxError):
        for index, raw in enumerate(text.splitlines(), 1):
            if index in added and raw.lstrip().startswith("#"):
                comment_lines.add(index)
                add_finding(findings, rel, index, "no-comments", f"Comment in code: {raw.strip()[:80]}")

    tree = None
    try:
        tree = ast.parse(text)
    except SyntaxError:
        tree = None

    if tree is not None:
        for node in ast.walk(tree):
            if isinstance(node, (ast.Module, ast.ClassDef, ast.FunctionDef, ast.AsyncFunctionDef)):
                body = getattr(node, "body", [])
                if (
                    body
                    and isinstance(body[0], ast.Expr)
                    and isinstance(body[0].value, ast.Constant)
                    and isinstance(body[0].value.value, str)
                ):
                    doc = body[0]
                    end = getattr(doc, "end_lineno", doc.lineno)
                    for line in range(doc.lineno, end + 1):
                        doc_lines.add(line)
                    report_range(findings, rel, added, doc.lineno, end, "no-docstrings", "Python docstring is not allowed")
            if isinstance(node, ast.ExceptHandler) and len(node.body) == 1:
                statement = node.body[0]
                is_empty = isinstance(statement, ast.Pass) or (
                    isinstance(statement, ast.Expr)
                    and isinstance(statement.value, ast.Constant)
                    and statement.value.value is Ellipsis
                )
                if is_empty:
                    report_range(
                        findings,
                        rel,
                        added,
                        node.lineno,
                        getattr(node, "end_lineno", node.lineno),
                        "no-swallowed-errors",
                        "Empty except swallows the error",
                    )

    for index, raw in enumerate(text.splitlines(), 1):
        if index not in added or index in comment_lines or index in doc_lines:
            continue
        if re.search(r"(?<![\w.])print\s*\(", raw):
            add_finding(findings, rel, index, "no-debug-leftovers", "Debug print in code")
        if re.search(r"\bbreakpoint\s*\(", raw):
            add_finding(findings, rel, index, "no-debug-leftovers", "Debug breakpoint in code")
        if re.search(r"\bpdb\.set_trace\s*\(", raw):
            add_finding(findings, rel, index, "no-debug-leftovers", "Debug pdb.set_trace in code")


def is_regex_start(previous):
    if previous in {
        "",
        "(",
        "[",
        "{",
        ",",
        ";",
        ":",
        "=",
        "!",
        "?",
        "&",
        "|",
        "+",
        "-",
        "*",
        "%",
        "^",
        "~",
        "<",
        ">",
    }:
        return True
    return previous in {
        "return",
        "case",
        "throw",
        "typeof",
        "instanceof",
        "in",
        "of",
        "delete",
        "void",
        "new",
        "yield",
        "await",
        "else",
        "do",
    }


def scan_js_comments(text):
    comments = []
    index = 0
    length = len(text)
    line = 1
    state = "code"
    quote = ""
    start_line = None
    regex_class = False
    previous = ""

    while index < length:
        char = text[index]
        nxt = text[index + 1] if index + 1 < length else ""

        if state == "code":
            if char == "\n":
                line += 1
                index += 1
                continue
            if char in " \t\r":
                index += 1
                continue
            if char == "/" and nxt == "/":
                state = "line"
                start_line = line
                index += 2
                continue
            if char == "/" and nxt == "*":
                state = "block"
                start_line = line
                index += 2
                continue
            if char == "/" and is_regex_start(previous):
                state = "regex"
                regex_class = False
                index += 1
                continue
            if char in ('"', "'", "`"):
                quote = char
                state = "double" if char == '"' else "single" if char == "'" else "template"
                previous = char
                index += 1
                continue
            if char.isalnum() or char in "_$":
                end = index
                while end < length and (text[end].isalnum() or text[end] in "_$"):
                    end += 1
                previous = text[index:end]
                index = end
                continue
            previous = char
            index += 1
            continue

        if state == "line":
            if char == "\n":
                comments.append((start_line, line, "//"))
                state = "code"
                line += 1
                index += 1
                continue
            index += 1
            continue

        if state == "block":
            if char == "\n":
                line += 1
                index += 1
                continue
            if char == "*" and nxt == "/":
                comments.append((start_line, line, "/* */"))
                state = "code"
                index += 2
                continue
            index += 1
            continue

        if state in ("single", "double", "template"):
            if char == "\\":
                if nxt == "\n":
                    line += 1
                index += 2
                continue
            if state == "template" and char == "`":
                state = "code"
                index += 1
                continue
            if state == "single" and char == "'":
                state = "code"
                index += 1
                continue
            if state == "double" and char == '"':
                state = "code"
                index += 1
                continue
            if char == "\n":
                line += 1
                if state != "template":
                    state = "code"
                index += 1
                continue
            index += 1
            continue

        if state == "regex":
            if char == "\\":
                if nxt == "\n":
                    line += 1
                index += 2
                continue
            if char == "\n":
                state = "code"
                line += 1
                index += 1
                continue
            if char == "[":
                regex_class = True
                index += 1
                continue
            if char == "]":
                regex_class = False
                index += 1
                continue
            if char == "/" and not regex_class:
                state = "code"
                previous = "/"
                index += 1
                continue
            index += 1
            continue

    if state == "line":
        comments.append((start_line, line, "//"))
    if state == "block":
        comments.append((start_line, line, "/* */"))
    return comments


def scan_css_comments(text):
    comments = []
    index = 0
    length = len(text)
    line = 1
    while index < length:
        char = text[index]
        nxt = text[index + 1] if index + 1 < length else ""
        if char == "\n":
            line += 1
            index += 1
            continue
        if char == "/" and nxt == "*":
            start_line = line
            index += 2
            while index < length:
                if text[index] == "\n":
                    line += 1
                    index += 1
                    continue
                if text[index] == "*" and index + 1 < length and text[index + 1] == "/":
                    index += 2
                    comments.append((start_line, line))
                    break
                index += 1
            else:
                comments.append((start_line, line))
            continue
        index += 1
    return comments


def scan_html_comments(text):
    comments = []
    for match in re.finditer(r"<!--.*?-->", text, flags=re.S):
        start = text.count("\n", 0, match.start()) + 1
        end = text.count("\n", 0, match.end() - 1) + 1
        comments.append((start, end))
    return comments


def scan_js_lines(rel, lines, added, comment_lines, findings, is_typescript):
    for index in sorted(added):
        if index < 1 or index > len(lines) or index in comment_lines:
            continue
        raw = lines[index - 1]
        if re.search(r"(?<![\w.])console\.(log|debug|trace)\s*\(", raw):
            add_finding(findings, rel, index, "no-debug-leftovers", "Debug console call in code")
        if re.search(r"\bdebugger\b", raw):
            add_finding(findings, rel, index, "no-debug-leftovers", "Debug debugger in code")
        if is_typescript and re.search(r"(:\s*any\b|<any\b|\bas\s+any\b|\bArray\s*<\s*any\s*>)", raw):
            add_finding(findings, rel, index, "no-any-types", "any type is forbidden")
        if "@ts-ignore" in raw or "@ts-nocheck" in raw:
            add_finding(findings, rel, index, "no-type-suppression", "TypeScript type checking suppression is forbidden")
        if "eslint-disable" in raw:
            add_finding(findings, rel, index, "no-lint-suppression", "Disabling ESLint is forbidden")
        if re.search(r"\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}", raw):
            add_finding(findings, rel, index, "no-swallowed-errors", "Empty catch swallows the error")
        if re.search(r"\.catch\s*\(\s*(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>\s*\{\s*\}\s*\)", raw):
            add_finding(findings, rel, index, "no-swallowed-errors", "Empty .catch swallows the error")
        if re.search(r"\bcatch\s*(?:\([^)]*\))?\s*\{\s*$", raw):
            for next_index in range(index, len(lines)):
                next_raw = lines[next_index].strip()
                if not next_raw:
                    continue
                if next_raw.startswith("}"):
                    add_finding(findings, rel, index, "no-swallowed-errors", "Empty catch swallows the error")
                break


def scan_js_file(rel, text, added, findings, is_typescript):
    lines = text.splitlines()
    comment_lines = set()
    for start, end, kind in scan_js_comments(text):
        for line in range(start, end + 1):
            comment_lines.add(line)
        report_range(findings, rel, added, start, end, "no-comments", f"Comment ({kind}) in code")
    scan_js_lines(rel, lines, added, comment_lines, findings, is_typescript)


def scan_vue(rel, text, added, findings):
    lines = text.splitlines()
    comment_lines = set()
    script_blocks = []
    block_pattern = re.compile(r"<(script|style)\b([^>]*)>(.*?)</\1\s*>", flags=re.S | re.I)
    blocks = list(block_pattern.finditer(text))
    for match in blocks:
        tag = match.group(1).lower()
        attrs = match.group(2)
        inner = match.group(3)
        start_line = text.count("\n", 0, match.start(3)) + 1
        if tag == "script":
            end_line = start_line + inner.count("\n")
            script_blocks.append((start_line, end_line, attrs))
            for start, end, kind in scan_js_comments(inner):
                global_start = start + start_line - 1
                global_end = end + start_line - 1
                for line in range(global_start, global_end + 1):
                    comment_lines.add(line)
                report_range(
                    findings,
                    rel,
                    added,
                    global_start,
                    global_end,
                    "no-comments",
                    f"Comment ({kind}) in <script>",
                )
        else:
            for start, end in scan_css_comments(inner):
                global_start = start + start_line - 1
                global_end = end + start_line - 1
                for line in range(global_start, global_end + 1):
                    comment_lines.add(line)
                report_range(
                    findings,
                    rel,
                    added,
                    global_start,
                    global_end,
                    "no-comments",
                    "Comment in <style>",
                )
    spans = [(match.start(3), match.end(3)) for match in blocks]
    for match in re.finditer(r"<!--.*?-->", text, flags=re.S):
        if any(start <= match.start() < end for start, end in spans):
            continue
        start = text.count("\n", 0, match.start()) + 1
        end = text.count("\n", 0, match.end() - 1) + 1
        for line in range(start, end + 1):
            comment_lines.add(line)
        report_range(findings, rel, added, start, end, "no-comments", "HTML comment in <template>")
    for start_line, end_line, attrs in script_blocks:
        script_added = {line for line in added if start_line <= line <= end_line}
        is_typescript = bool(re.search(r'lang\s*=\s*["\']ts["\']', attrs))
        scan_js_lines(rel, lines, script_added, comment_lines, findings, is_typescript)


def scan_file(repo, rel, ranges, findings):
    file_path = repo / rel
    try:
        text = file_path.read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError):
        return None
    added = set()
    for start, end in ranges:
        added.update(range(start, end + 1))
    suffix = Path(rel).suffix.lower()
    if suffix == ".py":
        scan_python(rel, text, added, findings)
    elif suffix == ".vue":
        scan_vue(rel, text, added, findings)
    elif suffix in {".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs"}:
        scan_js_file(rel, text, added, findings, suffix in {".ts", ".tsx"})
    elif suffix in {".css", ".scss"}:
        for start, end in scan_css_comments(text):
            report_range(findings, rel, added, start, end, "no-comments", "CSS comment in code")
    elif suffix == ".html":
        for start, end in scan_html_comments(text):
            report_range(findings, rel, added, start, end, "no-comments", "HTML comment in code")
    return len(added)


def main():
    parser = argparse.ArgumentParser(description="Mechanical Clean Code scan for added lines")
    parser.add_argument("--repo", default=".", help="Path to git repository")
    parser.add_argument("--base", default=None, help="Base ref, for example origin/dev")
    parser.add_argument("--json", action="store_true", help="Print JSON report")
    args = parser.parse_args()

    repo = Path(args.repo).resolve()
    git_check = run_git(repo, "rev-parse", "--is-inside-work-tree")
    if git_check.returncode != 0 or git_check.stdout.strip() != "true":
        print(f"Not a git repository: {repo}", file=sys.stderr)
        return 2

    base = resolve_base(repo, args.base)
    ranges_by_file = collect_ranges(repo, base)
    findings = {}
    scanned_files = []
    added_total = 0
    for rel in sorted(ranges_by_file):
        added_count = scan_file(repo, rel, ranges_by_file[rel], findings)
        if added_count is None:
            continue
        scanned_files.append(rel)
        added_total += added_count

    ordered = [
        {"file": rel, "line": line, "rule": rule, "message": message}
        for (rel, line, rule), message in sorted(findings.items(), key=lambda item: (item[0][0], item[0][1], item[0][2]))
    ]

    if args.json:
        print(
            json.dumps(
                {
                    "repo": str(repo),
                    "base": base,
                    "files": scanned_files,
                    "added_lines": added_total,
                    "findings": ordered,
                },
                ensure_ascii=False,
                indent=2,
            )
        )
    else:
        print("Clean Code mechanical scan")
        print(f"repo: {repo}")
        print(f"base: {base or 'none (working tree only)'}")
        print(f"files: {len(scanned_files)}")
        print(f"added lines: {added_total}")
        if not ordered:
            print("No mechanical clean-code violations found.")
        else:
            for item in ordered:
                print(f"{item['file']}:{item['line']}: [{item['rule']}] {item['message']}")
            print(f"findings: {len(ordered)}")
    return 1 if ordered else 0


if __name__ == "__main__":
    sys.exit(main())
