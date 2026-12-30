# Clean Code Checklist — VetherForex

Apply this checklist only to added/modified lines, new files, and affected functions. For every item, look for concrete evidence in the diff rather than making general statements.

## 1. Comments and documentation

Forbidden in new and modified code:

- single-line and block comments: `//`, `/* ... */`, `# ...`, `<!-- ... -->`, JSDoc;
- Python docstrings on modules, classes, and functions;
- commented-out code and `TODO`, `FIXME`, `HACK`, `XXX` markers;
- section divider comments and explanations of the obvious;
- directives such as `eslint-disable`, `@ts-ignore`, `# noqa` used to bypass checks.

If logic is unclear without a comment, fix the code: give it a precise name, extract a function, or name the constant. There are no exceptions for business code. A shebang in an executable script is acceptable only when required, but it is not a reason to add explanations.

## 2. Naming

- A name reveals intent and answers "what is this", not "how it works".
- Names are pronounceable and easy to search: avoid `usr`, `mgr`, `tmp`, `val`, `data2`, `res` when meaning matters.
- Functions start with a verb: `fetchTrades`, `validatePassword`, `openEdit`, `calculateProfit`.
- Booleans and flags: `isPinned`, `hasMore`, `canSubmit`, `shouldRefresh`, `statusTouched`.
- Module constants use `UPPER_SNAKE_CASE`; variables and functions use `camelCase` in JS/Vue and `snake_case` in Python.
- Names must not mislead: `items` must not be an object, `isOpen` must not mean "closed".
- Do not use Hungarian notation or redundant prefixes (`strName`, `arrItems`).
- Name collections in plural: `trades`, `notes`, `pendingDelete`.

## 3. Functions and Single Responsibility

- One function has one reason to change and one level of abstraction.
- Size guideline: up to ~30–40 lines. A function over 50 lines is a reason to split it unless it is flat declarative configuration.
- Nesting depth for conditions and loops is at most 2–3 levels; use early returns and guard clauses.
- Do not mix data loading, validation, business logic, formatting, and side effects in one function.
- Avoid boolean parameters that switch function behavior; prefer two explicit functions or an options object.
- A command changes state and returns nothing; a query returns a result and does not change state.
- Do not introduce side effects that are unexpected for the function name.
- Vue components: `<script setup>`, Composition API, logic grouped by concern; do not overload one component with unrelated responsibilities.

## 4. DRY, KISS, YAGNI

- Identical logic in two or more places moves to a shared function, composable, or utility.
- Do not duplicate validation, formatting, error handling, API requests, or calculations.
- Do not extract a single simple fragment into an abstraction: the abstraction must pay for itself.
- Do not add parameters, flags, configuration, or generalizations "for the future" that the task does not require.
- Choose the simplest solution that satisfies current requirements.

## 5. Dead code and diff hygiene

- No unused imports, variables, parameters, functions, components, routes, or exports.
- No unreachable branches, duplicate conditions, or always-true/always-false checks.
- No commented-out code, `console.log`, `debugger`, `print`, `breakpoint`, `pdb.set_trace`.
- No accidental formatting, indentation, or unrelated-file changes.
- No temporary files, debug data, hardcoded paths, or dummy values left behind.
- Delete code that became obsolete after the change.

## 6. Error handling

- Never swallow errors: `except Exception: pass`, `except: pass`, empty `catch`, `.catch(() => {})` are forbidden.
- Do not catch `Exception`/`Error` without a specific reason; handle expected errors and let the rest propagate.
- Error messages must be clear and localized at the UI layer.
- Validate input at layer boundaries: Pydantic schemas on the backend, form validation on the frontend.
- Never hide an error behind a success toast or an empty state: the user must know about a failure.
- Do not use exceptions for ordinary branching when a condition is enough.

## 7. Magic values and constants

- Extract business-meaningful numbers and strings into named constants: limits, page sizes, timeouts, statuses, categories, keys.
- Obvious `0`, `1`, `-1` in math and indices are fine, as are values defined by an external contract when the context is clear.
- Do not compare enum-like statuses against raw strings in multiple places; use constants or a shared set.
- Do not duplicate URL strings, API paths, and i18n keys.

## 8. Types and contracts

- TypeScript: `any`, `as any`, `<any>`, `@ts-ignore`, `@ts-nocheck` are forbidden; type parameters, return values, props, and emits.
- Do not use unsafe casts (`as unknown as T`) unless unavoidable, and never as a substitute for proper typing.
- Python: follow the style of the surrounding module, annotate parameters and return values of new public functions, and use `Optional`/`| None` explicitly.
- Do not return different types from one function without an explicit contract.
- Do not pass shapeless dictionaries or arrays through multiple layers when the entity has an explicit schema.

## 9. Architecture and VetherForex conventions

Backend:

- Routes in `backend/app/routes/*` stay thin: validation belongs in Pydantic schemas, reusable logic in `utils`/`services`, and ownership checks go through `get_owned_or_404`.
- Do not duplicate ownership checks and typical CRUD operations in every route.
- Do not put business logic in SQLAlchemy models without a reason.
- Preserve the existing module and import structure; do not introduce circular dependencies.
- Never log or hardcode passwords and secrets.

Frontend:

- API calls go through `src/api` and the store/composable layer, not through new direct `fetch`/`axios` calls in components.
- Reuse existing `AppButton`, `AppInput`, `AppModal`, `EmptyState`, `ConfirmDialog`, composables `useFocusTrap`, `useScrollLock`, `useToast`, and i18n keys instead of building custom equivalents.
- Add new UI text to `src/i18n.js` for both `ru` and `en` at once.
- Follow the design system: Tailwind tokens (`vether-*`), existing classes, `<script setup>`, Composition API.
- Do not use `v-html`/`innerHTML` with user data without sanitization.
- Name events, props, and emits consistently with neighboring components.

General:

- Respect layer boundaries: a view/component does not reach into the database or backend modules directly; a backend route does not handle UI formatting or layout.
- Do not expand the public API contract without a reason; do not break existing fields and statuses.
- Do not change `render.yaml`, `.github/*`, or environment configuration without an explicit task.

## 10. Comments, documentation, and messages

- New docstrings are forbidden even in public functions and modules.
- README and user documentation are not code; update them when the task requires it, but never use them as a substitute for clean code.
- Error messages and i18n strings are part of the UI: they must be clear and free of technical slang.

## 11. Verifiability and regressions

- Changed backend compiles: `python3 -m compileall -q backend/app`.
- Changed frontend builds: `npm run build` in `frontend` when dependencies are installed.
- No obvious regressions: existing contracts, error handling, loading states, and empty states are preserved.
- If the project has tests, run the relevant ones; there is currently no test framework, so do not demand creating a test runner.
- If the review uncovers a real bug or security risk outside Clean Code, put it under "Incidental Risks" and keep it separate from code cleanliness.

## Severity scale

- **Blocker:** comments/docstrings, debug leftovers, `any`/type bypasses, swallowed errors, duplicated logic, dead code, SRP/architecture violations, misleading names, business magic values, broken build, accidental unrelated changes.
- **Warning:** debatable but non-critical naming, a function at the length boundary, an optional simplification, a minor style roughness. Does not block merge but is recorded in the report.
