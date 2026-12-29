# Contributing

## Protected branches

`dev`, `stage` and `main` are protected. Direct pushes, force pushes and branch deletion are disabled for everyone, including administrators.

The production environment is deployed from `main`, staging from `stage`, and development from `dev`.

## Workflow

1. Create a branch from `dev`, for example `feature/short-description`.
2. Commit and push changes to your branch.
3. Open a pull request targeting `dev`.
4. Wait for the `ci` and `owner-approval-gate` checks to pass.
5. Request an approval from `@Kirill-Unix`. A new push after approval requires a fresh approval.
6. Resolve all review conversations and keep the branch up to date with `dev`.
7. Merge using squash merge.

A pull request cannot be merged without an approval from `@Kirill-Unix`.

## Promotion

Changes move through pull requests only:

- `feature branch` -> `dev`
- `dev` -> `stage`
- `stage` -> `main`

## Deployment approvals

Deployment to `stage` and `production` requires manual approval by `@Kirill-Unix` in the GitHub Actions environment gate.
