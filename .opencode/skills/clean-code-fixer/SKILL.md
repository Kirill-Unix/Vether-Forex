---
name: Clean Code Fixer
description: "Reads the clean-code-review GitHub pull request comment, fixes every reported finding in the working tree, verifies the result, and asks the developer before committing and pushing to the same pull request. Use whenever the user asks to fix Clean Code findings, resolve a red clean-code-review check, address remarks from the clean-code-review PR comment, or apply clean-code-review fixes."
---

# Clean Code Fixer

## Purpose

Turn the findings published in the `clean-code-review` GitHub pull request comment into a verified local fix. The skill never commits or pushes silently: it shows the changes and asks the developer first. After a successful push it offers to run `clean-code-review` again.

The skill works together with the sibling `clean-code-review` skill. Its checklist and scanner are the source of truth for what counts as Clean Code.

## Safety rules

- Never commit, amend, or push without an explicit "yes" from the developer in the current conversation.
- Fix only findings from the `clean-code-review` comment and changes directly required by those fixes. Do not do unrelated refactors or reformatting.
- Never add comments, docstrings, debug calls, `any`, or type-bypass directives while fixing. Code must explain itself through names and structure.
- Preserve existing behavior, public contracts, API shapes, and database fields unless a finding explicitly requires a contract change approved by the developer.
- Never approve, merge, close, or force-push a pull request. Push only to the current PR head branch with a regular `git push`.
- Stop and ask if the current branch is not the PR head branch, if the comment has no actionable findings, if a finding is a false positive, or if a fix conflicts with requirements.
- Do not stage or commit unrelated user changes. Stage only the files changed for this task.

## Workflow

### 1. Resolve the pull request and read the review comment

Check the working tree and current branch:

```bash
git status --short
git branch --show-current
```

Run the helper from this skill's `scripts` directory to fetch the latest comment marked `<!-- clean-code-review -->`:

```bash
python3 <skill-dir>/scripts/read_clean_code_comment.py --repo . [--pr <number>]
```

Without `--pr` the script asks `gh` for the pull request of the current branch. It prints JSON with the PR metadata and the matching comment body, or `"comment": null` when no marked comment exists.

If there is no pull request, no marked comment, or the comment verdict is `CLEAN` with no findings, report that and stop.

Verify that the current branch equals the PR `headRefName`. If it does not and the working tree is clean, ask the developer whether to switch with `gh pr checkout <number>`. If there are local changes, stop and ask before switching.

### 2. Extract and fix the findings

Read the comment body. It can be in either of these formats:

- the CI mechanical report with a Markdown table `File | Line | Rule | Finding`;
- the full local report with blocker and warning sections, file references like `path:line`, rule tags, and concrete fixes. Section headings may be English or Russian.

Treat every blocking finding as required. Fix clear, low-risk warnings too; list ambiguous warnings for the developer instead of guessing.

Read the sibling checklist before editing: `../clean-code-review/references/clean-code-checklist.md`.

For each finding:

1. Open the file and the surrounding code. Understand the affected function and its callers.
2. Apply the smallest fix that resolves the finding without changing behavior.
3. For `no-comments` and `no-docstrings`: remove the comment or docstring. If the code becomes unclear, extract a precisely named function, variable, or constant instead of writing a replacement comment.
4. For semantic findings: follow the concrete fix in the comment and the checklist rules for naming, SRP, DRY, dead code, magic values, error handling, types, and project architecture.
5. When several findings describe the same root cause, fix the root cause once and do not duplicate the fix.
6. If a finding is wrong, obsolete, or cannot be fixed safely, leave the code unchanged for that finding and report why, with the proposed alternative.

Do not edit files until the findings are understood.

### 3. Verify the fixes

Re-run the mechanical scanner against the PR base:

```bash
python3 <skill-dir>/../clean-code-review/scripts/check_clean_code.py --repo . --base origin/<baseRefName>
```

Use `<baseRefName>` without `origin/` only when the remote ref does not exist locally. Pass `--base` matching the PR base.

Run the checks required by the changed stack:

- backend changed: `python3 -m compileall -q backend/app`;
- frontend changed and dependencies are installed: `cd frontend && npm run build`.

Also run `git diff --check` and inspect `git diff --stat`. Fix any new violation before asking to commit.

### 4. Ask before committing and pushing

Show the developer a concise summary:

- what was fixed and which files changed;
- which findings remain unresolved, if any;
- scanner and build results;
- the proposed commit message.

Then ask explicitly, for example:

> Commit and push these fixes to PR #<number>? Nothing has been committed yet.

Use the `question` tool when it is available; otherwise ask in the conversation. Wait for an explicit yes. Never treat silence, a request for more edits, or an earlier general instruction as confirmation.

If the developer says no, stop and leave the changes uncommitted in the working tree. State clearly that nothing was committed or pushed.

If the developer asks for adjustments, make them, verify again, and repeat this step.

### 5. Commit and push after confirmation

Only after an explicit yes:

1. Confirm the current branch still matches the PR head branch.
2. Capture the list of files changed for this task. Check `git status --short` for pre-existing unrelated changes and leave them unstaged.
3. Stage only the task files, for example `git add path/one path/two`.
4. Commit with a Conventional Commit message, for example `fix: resolve clean code review findings`. Do not add comments or extra explanation files.
5. Push with a regular `git push`. Never use `--force`, `--force-with-lease`, or push to another branch.
6. Report the commit SHA, branch, PR link, and that the push automatically removes the `ready-for-review` label (the review check is stale on the new head). The PR comment and the required check update when a developer with write access adds the label again.

If push fails, report the error. Do not bypass branch protection or switch branches without permission.

### 6. Offer another review

After a successful push, offer to run the sibling `clean-code-review` skill on the updated branch now, because the GitHub comment may contain semantic findings beyond the mechanical CI scan. For example:

> Fixes are pushed to PR #<number>. Run `clean-code-review` again now to verify the result, or ask a developer with write access to add the `ready-for-review` label again to trigger a fresh CI review. When the CI review passes, the label stays and the team gets a Telegram alert that the PR awaits approval.

If the developer agrees, invoke the `clean-code-review` skill for the current branch and base. Do not claim the review is clean until that skill or CI confirms it.
