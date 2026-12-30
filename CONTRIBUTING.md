# Contributing

## Protected branches

`dev`, `stage` and `main` are protected. Direct pushes, force pushes and branch deletion are disabled for everyone, including administrators.

The production environment is deployed from `main`, staging from `stage`, and development from `dev`.

## Workflow

1. Create a branch from `dev`, for example `feature/short-description`.
2. Run the `clean-code-review` skill locally before pushing when possible.
3. Commit and push changes to your branch.
4. Open a pull request targeting `dev`.
5. Wait for the `clean-code-review`, `ci` and `owner-approval-gate` checks to pass.
6. If `clean-code-review` is red, read its GitHub comment, fix every finding, push a new commit, and wait for the check to run again.
7. Request an approval from `@Kirill-Unix` only after `clean-code-review` is green. A new push after approval requires a fresh approval and a fresh green check.
8. Resolve all review conversations and keep the branch up to date with `dev`.
9. Merge using squash merge.

A pull request cannot be merged until `clean-code-review` and `ci` are green and the PR has an approval from `@Kirill-Unix`. The `owner-approval-gate` also stays red while `clean-code-review` fails.

The `clean-code-review` check runs the skill's mechanical scanner on the PR diff, updates a single PR comment with `scripts/clean_code_review.py`, and blocks merge while findings exist. Semantic findings from the skill can be posted into the same comment locally with `python3 scripts/clean_code_review.py --repo . --base origin/dev --pr <number> --publish --report-file <report.md>`.

## Promotion

Changes move through pull requests only:

- `feature branch` -> `dev`
- `dev` -> `stage`
- `stage` -> `main`

## Deployment approvals

Deployment to `stage` and `production` requires manual approval by `@Kirill-Unix` in the GitHub Actions environment gate.
