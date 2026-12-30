# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: the whole product as it stands today. Read this first
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: how we write code here. Read it before you write or change any code, and follow it
- `docs/REVIEW.md`: what every change is reviewed against before it merges
- `docs/STATUS.md`: what's done so far
- `docs/changes/<branch name>/`: one folder for each change, with its `intent.md` and `plan.md`. Read only the folder for the current branch, if it has one. The others are history
- `docs/IMPROVE.md`: how we improve this harness. Follow it at Deploy, after the review fixes and before the merge
- `.claude/agents/`: Claude Code's subagents. `reviewer` reviews a change against `docs/REVIEW.md`, and `ui-check` checks the running app in the browser

Update `docs/STATUS.md` when you finish a piece of work

When the plan, the build or the person settles how the product looks or behaves, and `docs/spec.md` doesn't already say so, update the spec in the same piece of work. If the change's `intent.md` no longer matches, update that too

## Checks and tests

- `npm run check` runs everything: formatting, lint, types, a scan for secrets, then `npm test`'s tests, with at least 80% unit test coverage. It fails if any of them fails. It needs gitleaks installed.
- Run `npm run check` and make sure it passes before calling any work done.
- `npm run check:quick` is the same without the end-to-end tests. Use it while you work.
- `npm run format` fixes the formatting.
- Fix what the checks find. Don't turn off or weaken a rule, or lower the coverage, without asking first.
- Hooks run some of this for you. A commit formats the staged files, then runs lint, types and gitleaks (`lefthook.yml`). In Claude Code, `npm run check:quick` runs when you finish a turn, and you can't touch `.env` (`.claude/hooks/`). Don't skip or work around a hook.
- GitHub Actions scans for secrets, then runs `npm run check:quick` on Linux, on every push to any branch (`.github/workflows/ci.yml`). It leaves out the end-to-end tests, so they only run on your computer, in `npm run check` and `npm test`. If it fails, find the root cause and fix it. Don't skip or weaken a test.
- `npm test` runs every test: backend unit tests (pytest), then the frontend type check and unit tests (Vitest), then the end-to-end tests in Chrome (Playwright). It stops at the first suite that fails.
- The tests start the app themselves on their own ports (8100, 5180) with their own database (`data/e2e.db`), so nothing else needs to be running and your data is never touched. They also work while the app is open.
- A plan can list checks to do by hand. Tick each one in `plan.md` once it's done, and only then, and end your reply with the ones left for the person.
