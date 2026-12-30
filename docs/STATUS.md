## How to run

You need Node 24 or later, uv and Google Chrome, and gitleaks for `npm run check` and for every commit. The first install needs an internet connection; after that the app works offline.

- `npm install`, once. uv sets up Python by itself the first time a command uses it.
- `npm run dev` starts the backend on port 8000 and the app on port 5173, and opens the dashboard in the browser. A new database is filled with sample data.
- `npm test` runs the backend, frontend and browser tests, and fails if any test fails. It uses its own database and ports, so it never touches your data.
- `npm run check` runs formatting, lint, types, the scan for secrets and all the tests. `npm run check:quick` leaves out the browser tests, and `npm run format` fixes the formatting.
- `npm run seed` empties the database and fills it with fresh sample data.

The data lives in `data/accountable.db`. Set `ACCOUNTABLE_DB` to use another file.

## Ideas for later

- 2026-12-29: In dark mode, the industry suggestions on the organization form open white, and away from their field. The browser draws them, from the `<datalist>` in `frontend/src/forms/OrganizationForm.tsx`. The screenshot looks like a code editor's built-in browser, so check Google Chrome first. Left for later, and it doesn't hold up the merge.

## Progress


- 2026-11-23: `docs/intent.md` agreed. Nothing built yet.
- 2026-11-23: `docs/spec.md` written, with the choices it makes listed at the top for review. Nothing built yet.
- 2026-11-23: Three mockups of the dashboard and pipeline in `docs/mockups/`, each with screenshots. None chosen yet.
- 2026-12-02: The five open choices at the top of `docs/spec.md` agreed, all as recommended.
- 2026-12-02: Mockup chosen: B's dashboard with C's pipeline, joined in `docs/mockups/chosen.html` with screenshots, and recorded in `docs/spec.md`. Nothing built yet.
- 2026-12-07: `docs/plan.md` written: files that change, eight phases of work, risks, and the tests that prove it. Nothing built yet.
- 2026-12-07: Build phase 1 done: the skeleton runs, with the sidebar and five empty pages, and `npm test` runs pytest, Vitest and Playwright.
- 2026-12-07: Build phase 2 done: the four tables, the stage, position and delete rules, the timelines, and every API request except the dashboard, with 49 backend tests.
- 2026-12-07: Build phase 3 done: dashboard figures, the sample data, the start-up fill and `npm run seed`, with 75 backend tests.
- 2026-12-07: Build phase 4 done: the Organizations, Contacts and Deals tables, with search, sort, add, edit and delete, the status chips and late deals. 75 backend, 27 frontend and 12 browser tests pass.
- 2026-12-07: Build phase 5 done: the organization, contact and deal pages, logging activities, and timelines with tick, edit and delete. 75 backend, 39 frontend and 18 browser tests pass.
- 2026-12-07: Build phase 6 done: the pipeline board, with drag and keyboard moves that show at once and undo with a message if the save fails, column totals, Late tags and Add deal per column. 75 backend, 49 frontend and 27 browser tests pass.
- 2026-12-07: Build phase 7 done: the dashboard, with the greeting, follow-ups you can tick, expected revenue, revenue won, win rate, the two charts, the funnel and recent activity. 75 backend, 55 frontend and 35 browser tests pass.
- 2026-12-07: Build phase 8 done: look tests (screenshots, fonts, no outside requests), every screen checked at 1440, 1280 and 1024. 75 backend, 55 frontend and 38 browser tests pass. Left to do by hand: the walkthrough under Proof in `docs/changes/mvp/plan.md`.
- 2026-12-07: Final review fixes: saves commit before the reply, a new activity gets the time it's saved, failed saves each show a message and put back what's saved, and a message says when data can't be loaded. 76 backend, 56 frontend and 45 browser tests pass. Six small issues are noted for later, and the by-hand walkthrough is still to do.
- 2026-12-07: `npm test` checked: it runs all 76 backend, 56 frontend and 45 browser tests, and exits with an error if any fail (shown with a temporary failing test). How to run the tests is now in `AGENTS.md`.
- 2026-12-07: Dashboard and pipeline compared with `docs/mockups/chosen.html` in Chrome at 1440 wide, and fixed to match: font sizes and spacing of the follow-ups, money tiles, funnel and recent activity; chart sizes, round $40K steps, and the bar and line charts now share each month's position; the board's side padding, Won and Lost column widths and the card Late tag. The pipeline still fits 1280 without scrolling. 76 backend, 56 frontend and 45 browser tests pass.
- 2026-12-28: Docs reorganized for future changes. `docs/spec.md` now describes the whole product as it stands and is read first. The MVP's `intent.md` and `plan.md` moved to `docs/changes/mvp/`, and each new change gets its own folder in `docs/changes/`. No code changed.
- 2026-12-28: Coding standards added in `docs/STANDARDS.md`. `AGENTS.md` points to them and `docs/REVIEW.md` checks changes against them. No code changed.
- 2026-12-28: `npm run check`, `npm run check:quick` and `npm run format` added. All the code is formatted, and everything the checks found is fixed with no rule turned off or weakened. Unit test coverage is now 98% for both the backend and the frontend. 97 backend, 227 frontend and 45 browser tests pass. The app behaves the same, except that Edit activity now opens on its first field, not its Close button.
- 2026-12-28: Three hooks added. lefthook formats the staged files before each commit, then runs lint, types and gitleaks. In Claude Code, one hook runs `npm run check:quick` at the end of a turn and sends back a failure once, and another blocks edits to `.env` and any shell command that names it. The commit hook was tested with real commits in a scratch clone, and the other two in real Claude Code sessions as well. The `npm test` and `git push` permission rules in `.claude/settings.json` had a stray space that stopped them working, now fixed. The app didn't change.
- 2026-12-28: CI added in `.github/workflows/ci.yml`: on every push, GitHub scans for secrets and then runs `npm run check`. In CI, Playwright also writes its HTML report, which is uploaded if the run fails. The steps were tested in a fresh clone on a Mac. The first run on GitHub is still to come.
- 2026-12-28: `docs/IMPROVE.md` added: how to improve the harness after each change. `AGENTS.md` says to follow it at Deploy, after the review fixes and before the merge. No code changed.
- 2026-12-28: Dark mode agreed in `docs/changes/dark-mode/intent.md`, and `docs/spec.md` now describes the product with it. Nothing built yet.
- 2026-12-28: Dark mode plan written in `docs/changes/dark-mode/plan.md`: files that change, four phases of work, risks, and the tests that prove it. Nothing built yet.
- 2026-12-28: Dark mode phase 1 done: every color variable has one job, and no color is written outside `theme.css`, with a test that checks it. Light mode is unchanged, shown by 33 screenshots that match pixel by pixel.
- 2026-12-28: Dark mode phase 2 done: the dark colors are in `theme.css`, with unit tests that every text shade and label has a contrast of at least 4.5.
- 2026-12-28: Dark mode phase 3 done: the switch is at the bottom of the sidebar. The choice is remembered, and pages open in the chosen mode with no flash.
- 2026-12-28: Dark mode phase 4 done: browser tests measure the contrast of all the text on every screen, and screenshots of the dashboard and pipeline in both modes are in `docs/changes/dark-mode/`. 97 backend, 235 frontend and 60 browser tests pass. Left to check by hand: that the date picker, drop-down lists and industry suggestions open dark, as Playwright can't photograph them. Found but not changed, as light mode has it too: a card dragged by mouse shows the grey hover ring, not its Cerulean outline.
- 2026-12-29: A card dragged by mouse now shows its Cerulean outline in both modes, not the grey hover ring, with a browser test for each mode. This is the one change to how light mode looks, apart from the switch, and was agreed after phase 4. 97 backend, 235 frontend and 62 browser tests pass.
- 2026-12-29: Harness improved after dark mode, following `docs/IMPROVE.md`. The browser tests now run while the app is open, as they have a Vite cache of their own. Git ignores the chats a coding agent saves in the project folder. `AGENTS.md` says to tick each check by hand once it's done and to keep `docs/spec.md` in step with later decisions, and `docs/IMPROVE.md` keeps a list of mistakes seen once. Dark mode's `intent.md` and `plan.md` and `docs/spec.md` now follow those two rules, with only the pop-ups left to check by hand. CI has now run on GitHub and passed, for `harness` and `main`. The app didn't change. 97 backend, 235 frontend and 62 browser tests pass.
- 2026-12-29: Two Claude Code subagents added in `.claude/agents/`, both on Sonnet. `reviewer` reviews a branch or a commit with `docs/REVIEW.md`, and a hook, `.claude/hooks/block-write-commands.mjs`, lets it run only commands that read. `ui-check` checks the running app in the browser against the brand skill and `docs/spec.md`, and saves its screenshots in `.playwright-mcp/`. The app didn't change.
- 2026-12-29: CI is quicker: it now runs `npm run check:quick`, which leaves out the browser tests, and no longer uploads the Playwright report. The browser tests only run on your computer, in `npm run check` and `npm test`. The app didn't change.
