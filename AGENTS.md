# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: the whole product as it stands today. Read this first
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: how we write code here. Read it before you write or change any code, and follow it
- `docs/STATUS.md`: what's done so far
- `docs/changes/<branch name>/`: one folder for each change, with its `intent.md` and `plan.md`. Read only the folder for the current branch, if it has one. The others are history

Update `docs/STATUS.md` when you finish a piece of work

## Tests

- `npm test` runs every test: backend unit tests (pytest), then the frontend type check and unit tests (Vitest), then the end-to-end tests in Chrome (Playwright).
- It stops at the first suite that fails and exits non-zero, so it passes only if every test passes.
- It starts the app itself on its own ports (8100, 5180) with its own database (`data/e2e.db`), so nothing else needs to be running and your data is never touched.
- Run it and make sure it passes before calling any work done.
