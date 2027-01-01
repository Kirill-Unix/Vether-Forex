---
name: Clean Code Review
description: "Reviews the user's code changes on top of the current codebase against project Clean Code rules before commit, push, PR or merge. Use whenever the user asks to check Clean Code, code quality, review changes/diff/branch, check readiness for merge, or invokes clean-code-review. Inspects only changed lines and new files, flags comments, docstrings, duplication, dead code and other violations, and reports blocking findings with concrete fixes."
---

# Clean Code Review

## Purpose

Review the changes the user made on top of the current codebase and keep Clean Code violations out of merge. The skill works as a strict reviewer: first it collects the actual diff, then runs the mechanical scanner, then checks semantic principles against the checklist and produces a report with a verdict.

By default, the skill **only reviews and reports**. Do not edit files until the user explicitly asks to fix the findings.

## Scope

- Repository: the current working directory or the path provided by the user.
- Comparison base: `--base` when the user specifies one; otherwise the first existing ref from `origin/dev`, `dev`, `origin/main`, `main`.
- Changes include:
  - committed changes on the current branch relative to the merge-base with the base;
  - staged and unstaged working tree changes;
  - new untracked files.
- Review only added/modified lines, new files, and functions directly affected by the changes. Do not blame the author for pre-existing issues outside the diff unless the change made them worse.
- Ignore `node_modules`, `dist`, `build`, `__pycache__`, `.venv`, `venv`, lock files, and generated artifacts. If a generated file appears in the diff, report it separately.
- Do not run `git fetch` unless explicitly asked; use local refs.

## CI/CD integration

The repository enforces Clean Code as a required CI stage with a **manual** run policy driven by the `ready-for-review` label:

- `.github/workflows/clean-code-review.yml` runs the review on `pull_request_target: labeled` when the `ready-for-review` label is added to an open PR. There is no automatic review run on new pushes.
- The job verifies the labeler has `write`/`admin` permission (otherwise the check fails), checks out the PR head SHA and runs `scripts/clean_code_review.py`, which uses this skill's scanner on the PR diff. It writes the findings into a single PR comment marked with `<!-- clean-code-review -->` and exits non-zero when violations exist, so the required check turns red.
- Label semantics — the label means "review passed, awaiting approval":
  - review green → the label stays and a Telegram alert "passed Clean Code Review — awaits Approve" is sent to the team group with an @-mention of the requested reviewers (`TELEGRAM_REVIEWER_MAP` repo variable);
  - review red → the workflow automatically removes the label; fix the findings and re-add it;
  - new push (`synchronize`) → the `review-label-guard` job automatically removes the label because the check is stale on the new head.
- `clean-code-review` is a required status check on protected branches. After a new push the check is absent on the new head commit, so the PR stays blocked until the label is added again and the review passes.
- `owner-approval-gate` waits indefinitely for a `clean-code-review` check run to appear on the current head commit, then requires it to be green before evaluating approval.
- The author fixes the findings and pushes a new commit; a reviewer re-adds the label. Once the check is green and the alert arrives, the owner approves and the PR can be merged.
- Because the trigger is `pull_request_target`, GitHub executes the workflow version from the **default branch** and the check run is associated with the PR, so it satisfies branch protection (unlike `workflow_dispatch` runs, whose check runs live in a separate check suite and do not count as required checks). Workflow changes take effect only after promotion to `main`.
- The workflow comment covers mechanical rules. Semantic findings from this skill can be published locally into the same PR comment with:
  ```bash
  python3 scripts/clean_code_review.py --repo . --base <base> --pr <number> --publish --report-file <report.md>
  ```
  The report file must be written in Markdown and should include concrete file/line/fix blockers. Without `--report-file`, the script publishes the generated scanner report.

## Workflow

1. **Identify the base and changes.** Run `git status --short` and `git diff --stat`. If the user did not specify a base, pick the first available ref from the list above. Do not ask the user when the base can be resolved automatically.
2. **Run the mechanical scanner.** From the skill directory or by absolute path:
   ```bash
   python3 <skill-dir>/scripts/check_clean_code.py --repo <repo> [--base <ref>]
   ```
   The script checks added lines for comments, docstrings, debug calls, `any`, `@ts-ignore`, empty `except`/`catch`, and prints `path:line: [rule] message`. A non-zero exit code means mechanical violations were found. The script is an aid, not a replacement for semantic review.
3. **Read the diff and context.** Inspect the full diff and the changed files around the edits. When needed, check related imports, callers, components, and stores to understand duplication, coupling, and side effects. Read untracked files in full.
4. **Check semantic principles.** Read `references/clean-code-checklist.md` next to the skill and go through every category. The script cannot reliably judge naming, SRP, duplication, complexity, architecture, or dead code; that is your responsibility.
5. **Check that the changes do not break the build.** If backend changed and Python is available, run `python3 -m compileall -q backend/app`. If frontend changed and dependencies are installed, run `npm run build` in `frontend`. Do not install dependencies unless necessary. Treat build failures as blockers.
6. **Produce the report** using the template below. Do not restate rules for volume: list concrete findings with file, line, reason, and fix.
7. **Publish when requested.** If the user asks to record the review in GitHub, save the full Markdown report to a temporary file and run `python3 scripts/clean_code_review.py --repo . --base <base> --pr <number> --publish --report-file <report.md>`. The script updates the existing review comment instead of creating duplicates.

## Mandatory rules (blockers)

The full list with examples lives in `references/clean-code-checklist.md`. In short, the following block merge:

- **Comments and docstrings:** no new comments (`//`, `/* */`, `#`, `<!-- -->`, JSDoc) and no Python docstrings. Code must explain itself through names and structure. Commented-out code and `TODO`/`FIXME` also block.
- **Debug leftovers:** `console.log`, `debugger`, `print`, `breakpoint`, `pdb.set_trace`, debug flags.
- **Types:** `any`, `as any`, `@ts-ignore`, `@ts-nocheck` in TypeScript; unsafe casts without a real need.
- **Naming:** vague, abbreviated, or misleading names; boolean flags without `is`/`has`/`can`/`should`; functions without a verb; constants violating project conventions.
- **Functions:** Single Responsibility violations, long functions, deep nesting, boolean flag parameters, mixing commands and queries, unnecessary side effects.
- **Duplication and dead code:** copy-pasted logic, unused imports, variables, functions, routes, components, unreachable branches, speculative abstractions.
- **Errors and magic values:** swallowed errors (`except: pass`, empty `catch`), meaningless messages, magic numbers and strings instead of named constants.
- **Project architecture:** business logic in route handlers, direct HTTP calls bypassing `api`/stores, broken backend/frontend layer boundaries, circular dependencies.
- **Security and cleanliness:** secrets and tokens in code, `v-html`/`innerHTML` with unvalidated data, unrelated changes outside the task.

## Avoiding false positives

- Do not treat `//` inside a string, URL `https://...`, a regex literal, or a template string as a comment. The mechanical scanner handles this, but double-check when in doubt.
- Do not ask for comments or docstrings as documentation; they are forbidden in this project.
- Do not propose abstractions for their own sake: if simple logic is used once, it is not duplication.
- Do not rename existing public APIs, database fields, or contracts without a reason.
- Do not demand frameworks or tests the project does not have; verify what exists.
- If the change is small and clean, keep the report short.

## Report format

Respond in the user's language. Use this structure:

```markdown
## Clean Code Review

**Scope:** `<base or working tree>` · files: N · added lines: M
**Verdict:** CLEAN / CHANGES REQUESTED

### Blockers

1. `path/to/file.ext:42` — `[rule]`
   **What:** short description of the violation.
   **Why:** which Clean Code principle is violated and why it hurts maintainability.
   **Fix:** concrete action without comments or docstrings.

### Warnings

- `path/to/file.ext:10` — optional improvement that does not block merge.

### Checklist

- Comments and docstrings: ✅ / ❌
- Naming: ✅ / ❌
- Functions and SRP: ✅ / ❌
- DRY and dead code: ✅ / ❌
- Error handling and magic values: ✅ / ❌
- Types and security: ✅ / ❌
- Architecture and project conventions: ✅ / ❌
- Build and compilation: ✅ / ❌ / not run

### Incidental Risks

Only when reading the diff reveals real bugs, regressions, or security risks outside Clean Code. Do not invent this section if there are none.
```

Set the verdict to `CLEAN` only with zero blockers. If there are blockers, use `CHANGES REQUESTED`. Do not say "ready to merge" while blockers remain. When relevant, remind the user that Clean Code Review does not replace functional or security review.

## When the user asks to fix

1. Fix only violations in changed files and only within the current task.
2. Remove comments and docstrings, rename entities, split functions, extract constants, delete dead code, and remove duplication.
3. Re-run the scanner and build checks after the fixes.
4. Give a short summary of what was fixed and what remains.
