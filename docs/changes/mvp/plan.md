# Plan: building the Accountable MVP

> Note: this is the plan as it was when the MVP was built. `docs/intent.md` is now `intent.md` in this folder. The rule numbers refer to `docs/spec.md` as it was then, in commit 251b1bb.

This plan builds what `docs/intent.md` asks for and `docs/spec.md` describes, with the stack in `docs/TECH_STACK.md`. The screens follow `docs/mockups/chosen.html` and its two screenshots. The brand rules are in `.claude/skills/brand/SKILL.md`.

Where this plan says "rule 13", it means the numbered choice in `docs/spec.md`. The spec wins if the two ever disagree.

## Files that change

Everything is new except `docs/STATUS.md`. Paths are from the repo root.

### Repo root

| File | What it holds | Phase |
| --- | --- | --- |
| `package.json` | npm workspace with `frontend/`. Scripts below. Dev dependencies: `concurrently`, `wait-on`, `@playwright/test` | 1 |
| `package-lock.json` | npm's lock file | 1 |
| `pyproject.toml` | Python 3.12 project named `accountable`. Dependencies: `fastapi`, `uvicorn`, `sqlalchemy`. Dev group: `pytest`, `httpx`. Built with `uv_build`, with `module-name = "backend"` and `module-root = ""`, so `uv sync` installs `backend` as a package. Take the `[build-system]` lines from the uv docs. Pytest setting: `testpaths = ["backend/tests"]` | 1 |
| `uv.lock` | uv's lock file | 1 |
| `.python-version` | `3.12`, so uv picks the right Python | 1 |
| `playwright.config.ts` | The end-to-end setup, described under Proof | 1 |

The root scripts. None uses shell-only syntax, so they work on Mac, Linux and Windows. `&&` works in every shell npm uses.

| Script | Runs |
| --- | --- |
| `dev` | `concurrently -k -n api,web "npm:dev:api" "npm:dev:web"` |
| `dev:api` | `uv run uvicorn backend.main:app --host 127.0.0.1 --port 8000` |
| `dev:web` | `wait-on http://127.0.0.1:8000/docs && npm run dev --workspace frontend` (which is `vite --open`). The browser opens only once the backend answers |
| `seed` | `uv run python -m backend.seed` |
| `test` | `npm run test:api && npm run test:web && npm run test:e2e` |
| `test:api` | `uv run pytest` |
| `test:web` | `npm run test --workspace frontend` (which is `tsc --noEmit && vitest run`) |
| `test:e2e` | `playwright test` |

`.gitignore` already covers `node_modules/`, `.venv/`, `*.db`, `test-results/` and `playwright-report/`, so it doesn't change. `README.md` is the course's guide and stays as it is.

### Backend (`backend/`)

#### How the backend is organized

`backend` is a real Python package, installed by `uv sync`, so `uv run` can import it from anywhere with no path settings. Each feature has its own folder, and every folder follows the same small recipe:

| File | Its one job | It never |
| --- | --- | --- |
| `api.py` | HTTP: the routes and their Pydantic request and reply models. Reads `clock` and passes the date in | Writes SQL |
| `queries.py` | Reading and writing the database with SQLAlchemy Core. Takes a connection and plain values, returns plain dicts, and raises `NotFound` or `NotAllowed` | Imports FastAPI or reads the clock |
| `rules.py` | Decisions in plain Python, such as what a stage change does. Only where there's real logic: deals and the dashboard | Touches the database |

How features use each other:

- To **read** another feature's data, a query uses the shared tables in `tables.py`.
- To **write** another feature's data, it calls that feature's `queries.py`. For example, winning a deal calls `contacts.queries.make_customer()`.
- No feature imports another feature's `api.py`. Only `main.py` imports them.
- The arrows point one way: `deals` uses `contacts` and `activities`, and neither of them imports `deals`. So there are no import loops.

The whole schema lives in one file, `tables.py`. If each feature held its own table, a table would only exist once its module was imported, and the seed could run on a new file with tables missing. One file is also what a migration tool reads later, when the data moves to Postgres.

A new area later, such as invoices, is a new folder with the same files and one line in `main.py`.

#### Files

| File | What it holds | Phase |
| --- | --- | --- |
| `__init__.py` | Empty | 1 |
| `main.py` | `create_app(db_path=None)`: builds the engine with `make_engine()`, keeps it on `app.state.engine`, mounts each feature's router under `/api`, and on start creates any missing tables and loads the sample data if the database is empty. Three error handlers: `NotFound` to 404, `NotAllowed` to 409 with its message, and validation errors to 422 with a plain sentence such as "name: this field is required". `app = create_app()` for uvicorn | 1, 2, 3 |
| `db.py` | `db_path()`, which reads `ACCOUNTABLE_DB` (default `data/accountable.db`). `make_engine(path)`, which makes the folder if it's missing, turns on `PRAGMA foreign_keys=ON` for every connection with a connect event, and sets a 15 second busy timeout. `get_conn(request)`, a FastAPI dependency that opens one transaction per request on `request.app.state.engine`. No engine is made when the module loads, so each test can use its own file | 1 |
| `tables.py` | The shared `MetaData` and the four tables, with their links and delete rules | 2 |
| `clock.py` | `today()` and `now()`, the only place the date is read. `api.py` files call them through the module (`from backend import clock`), so a test that replaces `backend.clock.today` changes it everywhere | 2 |
| `errors.py` | `NotFound` and `NotAllowed(message)`, so queries can refuse without knowing about HTTP | 2 |
| `organizations/api.py`, `queries.py` | Routes. Queries for the table's counts and open value, the page, the delete counts, and the "has deals" check | 2 |
| `contacts/api.py`, `queries.py` | Routes. Email is checked with a simple pattern (text, `@`, text, `.`, text), with no extra package. Queries include the delete counts and `make_customer()` | 2 |
| `deals/rules.py` | The six stages, their labels and usual probabilities, and which are open. `stage_change(deal, changes, today)`, which returns the field updates and the timeline entry's wording. `new_order(ids, deal_id, index)`, which returns a column's new card order | 2 |
| `deals/api.py`, `queries.py` | Routes, including `POST /api/deals/{id}/move`. `save_deal()` and `move_deal()` apply the rules in one transaction: write the deal, add the stage entry, make the contact a customer, and write the new positions | 2 |
| `activities/api.py`, `queries.py` | Routes. Queries for logging, editing, ticking and deleting, `add_stage_entry()` for deals to call, and the three timelines. Refuses to make, change or delete a `stage` entry from outside | 2 |
| `dashboard/rules.py` | `build_dashboard(deals, activities, today)`, which works out every figure from plain rows | 3 |
| `dashboard/api.py`, `queries.py` | `GET /api/dashboard`. The queries load the deals and activities the figures need, through `tables.py` | 3 |
| `seed.py` | `build(today)` with a fixed random seed, and `reset(conn, today)`, which empties the tables and fills them in one transaction. It writes straight to the tables, since it sets dates in the past. `python -m backend.seed` makes its own engine from `db_path()`, creates any missing tables, then resets, so it works on a brand new file | 3 |
| `samples.py` | The handwritten lists: organization names, industries, people, deal names and activity descriptions | 3 |
| `tests/conftest.py` | A fresh database file in pytest's `tmp_path` for each test, a fixed "today" and "now", and a `TestClient` | 1, 2 |
| `tests/test_*.py` | Listed under Proof. One flat folder: rules tests need no database, API tests use the client | 1 to 3 |

Each feature folder also has an empty `__init__.py`.

The rules that matter most:

- **Stage change.** Every stage change goes through `deals.rules.stage_change()`: a new deal, an edit that changes the stage, and a move (rule 10). It sets the usual probability unless `changes` has one, and sets the close date to today for Won or Lost unless `changes` has one. The entry reads "Moved from Proposal to Negotiation", or "Added at Proposal" for a new deal. `deals.queries` writes what it returns.
- **Customer rule.** Any save that leaves a deal at Won with a main contact calls `contacts.queries.make_customer()`, including a new main contact on a won deal (rule 14).
- **Positions.** `deals.rules.new_order()` takes the deal out of its column and puts it at `index` in the target column. `index` is the card's final place in the target column, counting from 0, and is clamped to the column's length. `deals.queries` then writes positions 0, 1, 2 and so on to every card in both columns, in the same transaction. New deals and form stage changes use index 0 (rule 13).
- **Edits.** `PATCH` only applies the fields sent (`exclude_unset`), so "unless the same save sets a probability" means "unless the request has one".
- **Deletes.** The tables use `ON DELETE SET NULL` for a contact's organization and a deal's main contact, `ON DELETE CASCADE` for activities, and `ON DELETE RESTRICT` for a deal's organization. `organizations.queries` checks for deals first and raises `NotAllowed` with the spec's message, so the database rule is a safety net.
- **Times.** `occurred_at` and the `created_at` and `updated_at` times are stored as the computer's local time, with no time zone, since one computer uses it. Dates are `YYYY-MM-DD`.

The dashboard reply has this shape, so the frontend can be built against it:

```
open:        { count, value, expected }
by_stage:    [{ stage, count, value, expected }]   open stages only, for the stacked bar
won:         { count, value }                     last 12 months
win_rate:    { won, lost, rate }                  rate is null when none closed
months:      [{ month: "2026-01", revenue, count }]   12 entries, oldest first
funnel:      [{ stage, count, value }]            New to Won
follow_ups:  { overdue: [activity], upcoming: [activity] }
recent:      [activity]                           10 newest
```

Each `activity` in a reply or a timeline carries `id`, `type`, `description`, `occurred_at`, `follow_up_date`, `done`, and `contact` and `deal` as `{ id, name }` or null. A deal activity in a contact or organization timeline names its deal.

### Frontend (`frontend/`)

| File | What it holds | Phase |
| --- | --- | --- |
| `package.json` | Dependencies: `react`, `react-dom`, `react-router`, `@tanstack/react-query`, `@tanstack/react-table`, `recharts`, `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`, Radix UI (dialog, alert dialog, tooltip, toast), `lucide-react`, `date-fns`, `@fontsource/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono`. Dev: `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`. Scripts `dev` and `test` | 1 |
| `index.html`, `tsconfig.json` | The page shell and TypeScript settings | 1 |
| `vite.config.ts` | Port 5173 with `strictPort`. A proxy from `/api` to `http://127.0.0.1:${ACCOUNTABLE_API_PORT ?? 8000}`. Vitest settings: `jsdom`, the setup file | 1 |
| `src/main.tsx` | Imports the fonts and styles, and sets up TanStack Query, the router and the toast area | 1 |
| `src/App.tsx` | The routes from the spec, each inside the layout. Sets the browser tab title, such as "Deals \| Accountable" | 1 |
| `src/styles/theme.css` | Every color, tint, text shade, font, size, corner and space as a CSS variable (rule 34) | 1 |
| `src/styles/global.css` | Page background, base text, the Cerulean focus ring | 1 |
| `src/test/setup.ts` | Loads `jest-dom` for Vitest | 1 |
| `src/lib/api.ts` | A small `fetch` wrapper that throws an error carrying the reply's `detail` | 4 |
| `src/lib/types.ts` | The record and reply types, matching the reply models in the backend's `api.py` files | 4 |
| `src/lib/queries.ts` | One TanStack Query hook per request. After any change it refreshes every list it affects, including the dashboard and timelines | 4 |
| `src/lib/format.ts` | `money()` (`$12,500`), `moneyShort()` (`$85K`, `$1.2M`), `date()` ("Mar 14, 2026"), `ago()` ("3 days ago"), `websiteUrl()` (adds `https://` if it's missing) | 1, 4 |
| `src/lib/stages.ts` | The stages with their colors, tints, text shades and usual probabilities, and `isLate(deal, today)` | 4 |
| `src/lib/board.ts` | `boardFigures(deals)` for the header and columns, and `moveCard(columns, id, stage, index)` for the instant update | 6 |
| `src/lib/deleteMessages.ts` | The dialog wording from the spec's Deleting table, built from the counts | 4 |
| `src/components/Layout.tsx` | The floating white sidebar from mockup B with the five sections and their icons | 1 |
| `src/components/PageHeader.tsx` | Title, the short line under it, and the main button | 1 |
| `src/components/DataTable.tsx` | TanStack Table with the search box, sortable headings, edit and delete on each row, the empty line, and row click to open the record | 4 |
| `src/components/FormDialog.tsx` | The Radix dialog the add and edit forms open in | 4 |
| `src/components/ConfirmDelete.tsx` | The Radix alert dialog. Shows only Close when the delete isn't allowed | 4 |
| `src/components/Tag.tsx` | Stage, status, Late and follow-up tags: tint with its text shade | 4 |
| `src/components/EmptyState.tsx` | "No deals yet." with its add button | 4 |
| `src/components/Messages.tsx` | Radix toast, for "Couldn't save the deal. Try again." and the like | 4 |
| `src/components/Timeline.tsx` | The entries, with icon, "3 days ago" (exact time in a tooltip), what it's on, follow-up tag and tick box, edit and delete. No edit or delete on stage entries | 5 |
| `src/components/ActivityForm.tsx` | Note, Call or Email, description, when (starts at now), optional follow-up date. Also used to edit | 5 |
| `src/forms/OrganizationForm.tsx` | Name, website, industry (a `<datalist>` of industries already used, rule 24), notes | 4 |
| `src/forms/ContactForm.tsx` | Name, email, phone, job title, organization, status (starts as lead) | 4 |
| `src/forms/DealForm.tsx` | Rules 11 and 15. Main contact list: the organization's contacts, then everyone else, then "No main contact" | 4 |
| `src/pages/Organizations.tsx`, `Contacts.tsx`, `Deals.tsx` | The three tables. Contacts has the status chips with counts. Deals marks late rows | 4 |
| `src/pages/OrganizationPage.tsx`, `ContactPage.tsx`, `DealPage.tsx` | The record pages from the spec. The deal page has the row of six stages | 5 |
| `src/pages/Pipeline.tsx` and `src/pages/pipeline/` | `BoardHeader.tsx` (the Midnight panel and the stage strip from mockup C), `Column.tsx`, `DealCard.tsx` and the small Won and Lost card | 6 |
| `src/pages/Dashboard.tsx` and `src/pages/dashboard/` | `FollowUps.tsx`, `MoneyPanels.tsx` (expected revenue with the stacked bar, revenue won, win rate), `WonCharts.tsx` (Recharts area line and bars), `Funnel.tsx`, `RecentActivity.tsx` | 7 |
| `*.module.css` | A CSS module beside each component and page, using only the theme variables | 1 to 7 |
| `*.test.ts(x)` | Beside the code they test. Listed under Proof | 1 to 7 |

Components take their data and callbacks as props, and pages do the loading. So Vitest tests need no server and no mocked network.

The funnel is drawn as centered bars whose widths follow value, as in the mockup. It's a few lines of CSS, so it doesn't need a chart library.

### End-to-end (`e2e/`)

| File | What it holds | Phase |
| --- | --- | --- |
| `fixtures.ts` | A `test` that fails on any console error or page error, an `allowConsoleError(pattern)` for the few tests that cause one on purpose, an `api` helper for reading the test backend, and small helpers such as `openPage('Deals')` | 1 |
| `*.spec.ts` | Listed under Proof | 1, 4 to 8 |

### Docs

| File | Change | Phase |
| --- | --- | --- |
| `docs/STATUS.md` | How to install, run, test and reset, and a dated line for each phase finished | 1, 8 |
| `docs/plan.md` | This file | Now |

## Order of work

Each phase ends with the app running and a named check passing. Backend rules and their tests come before the screens that use them. The pipeline and dashboard come last, because they use everything before them.

### Phase 1. The skeleton runs and every test runner works

1. Root `package.json`, `pyproject.toml`, `.python-version`, then `npm install` and `uv sync` to make the lock files.
2. `backend/main.py` and `backend/db.py` with no tables yet. The app starts on 127.0.0.1:8000.
3. The Vite app: theme variables, fonts, the sidebar layout from mockup B, and an empty page for each of the five sections with its title and tab title.
4. `playwright.config.ts` and `e2e/fixtures.ts`.
5. One test of each kind: `test_app_starts` (pytest), `money` formats (Vitest), and `shell.spec.ts` (Playwright).
6. "How to run" in `docs/STATUS.md`.

**Done when:** `npm run dev` opens the browser on the dashboard shell, and `npm test` runs all three kinds of test and passes.

### Phase 2. Records, rules and the API

1. `tables.py`, `clock.py` and `errors.py`, and the three error handlers in `main.py`.
2. `deals/rules.py` and `test_deal_rules.py` first, since they need no database.
3. The `api.py` and `queries.py` of organizations, contacts, activities and deals, in that order, as in the spec's API table, including `POST /api/deals/{id}/move`.
4. The delete rules and their counts, and the three timelines.
5. Their pytest files, written alongside.

**Done when:** `npm run test:api` passes, and `/docs` lists every request in the spec's API table except the dashboard.

### Phase 3. Dashboard figures and sample data

1. `dashboard/rules.py` with `test_dashboard_rules.py`, then `GET /api/dashboard`.
2. `seed.py`, the start-up fill of an empty database, and `npm run seed`. The seed creates any missing tables first.
3. `test_dashboard.py`, `test_seed.py` and the rest of `test_startup.py`.

**Done when:** `npm run test:api` passes. `npm run seed` works on a deleted database file, and again with `npm run dev` running. `/api/dashboard` shows figures from the sample data.

### Phase 4. Tables and forms

1. `api.ts`, `types.ts`, `queries.ts`, the rest of `format.ts`, `stages.ts` and `deleteMessages.ts`.
2. `DataTable`, `FormDialog`, `ConfirmDelete`, `Tag`, `EmptyState` and `Messages`.
3. The three forms.
4. The Organizations, Contacts and Deals tables, with search, sort, add, edit, delete, the status chips and late rows. Rows are 44px with a light tint on hover. Money and figures are right-aligned in JetBrains Mono. Websites are links with `https://` added if it's missing. Emails and phone numbers are `mailto:` and `tel:` links (rule 26).
5. Their Vitest tests, and `organizations.spec.ts`, `contacts.spec.ts`, `deals.spec.ts` and `persistence.spec.ts`.

**Done when:** `npm test` passes, and each table can be used by hand against the sample data.

### Phase 5. Record pages, activities and timelines

1. The organization, contact and deal pages, including the buttons to add a contact or deal on an organization's page (rule 29). The organization page's open pipeline and revenue won are worked out from its deals. Website, email and phone are links, as in the tables.
2. `Timeline` and `ActivityForm`, with tick, untick, edit and delete.
3. Their Vitest tests, `activities.spec.ts`, and the record page tests in the three table specs.

**Done when:** `npm test` passes, and an activity logged on a deal shows in the deal's, its main contact's and its organization's timelines.

### Phase 6. The pipeline board

1. `board.ts`, then the board: header panel and stage strip, six columns with their figures and "Add deal", open cards and small Won and Lost cards.
2. dnd-kit with a `PointerSensor` and a `KeyboardSensor`, so cards move by mouse or keyboard to any place in any column.
3. The instant update: on drop, the cache is changed with `moveCard()`, then `POST /move` saves. If the save fails, the cache goes back to how it was and a message says "The move wasn't saved." Afterwards, deals, the dashboard and timelines are refreshed.
4. `board.test.ts` and `pipeline.spec.ts`.

**Done when:** `npm test` passes. A card dragged by mouse and one moved by keyboard both stay where they were dropped after a refresh.

### Phase 7. The dashboard

1. The greeting in Instrument Serif with today's date, and the "Add contact" and "Add deal" buttons from the mockup.
2. Follow-ups, overdue beside next 7 days, with tick to mark done. A ticked follow-up fades out of the list.
3. Expected revenue with open pipeline and the stacked bar, revenue won, and win rate, to the right of the follow-ups. Each one links to the screen behind it: expected revenue and open pipeline to the Pipeline, revenue won and win rate to Deals.
4. The revenue line with a soft fill, the deals won bars, the funnel, and recent activity in two columns.
5. `FollowUps.test.tsx`, `dashboard.spec.ts` and `first-start.spec.ts`.

**Done when:** `npm test` passes, and the dashboard's figures match `/api/dashboard`.

### Phase 8. The look, and sign-off

1. `look.spec.ts` saves screenshots of the dashboard and pipeline at 1440 by 900. Compare them by eye with `chosen-dashboard.png` and `chosen-pipeline.png`, and fix what differs in layout, color, type and spacing. The figures will differ, because the data is built from today.
2. Check every screen at 1280 and 1024 wide. Below 1280 the board scrolls sideways (rule 31).
3. Run `npm test` from a clean start and fix every failure.
4. Do the walkthrough by hand under Proof.
5. Finish `docs/STATUS.md`.

**Done when:** `npm test` passes, the screenshots match the mockup's design, and every item in the walkthrough has been checked.

## Risks

| Risk | What could go wrong | What this plan does |
| --- | --- | --- |
| "Today" in end-to-end tests | The sample data is built from the real date (rule 38), so tests can't hard-code dates or totals. Fixing the browser's clock alone would make the browser and the backend disagree about what's late | Tests use the real date. They check figures against `/api/dashboard` and `/api/deals`, or against records they make themselves. They never fix the browser clock. Exact figures are proved in pytest, where "today" is chosen |
| Settings on Windows | `ACCOUNTABLE_DB=x command` doesn't work in Windows shells | Settings are passed through Playwright's `webServer.env`, pytest's fixtures, and `execSync`'s `env` option, never in a script line |
| Test data touching real data | A test that writes to `data/accountable.db` would wreck the user's data | pytest uses `tmp_path`. Playwright runs the backend with `ACCOUNTABLE_DB=data/e2e.db` on port 8100 and Vite on 5180, so tests can run while the app is open (spec, Commands) |
| `localhost` and IPv6 | Node can resolve `localhost` to `::1`, but uvicorn listens on `127.0.0.1`, so the proxy fails | The proxy and the backend checks use `127.0.0.1` |
| Card positions | Renumbering one column but not the other leaves gaps or duplicates, and cards jump after a refresh `deals.rules.new_order()` works out the order, and `deals.queries` writes both columns in one transaction. pytest checks positions are 0 to n with no gaps after every kind of move |
| Stage rules in three places | The board, the form and new deals could each apply the rules a little differently | One function, `deals.rules.stage_change()`, used by all three, with tests for each path |
| Links between tables in SQLite | SQLite ignores foreign keys unless each connection turns them on, so deletes would leave orphans | A connect event turns them on for every connection. `test_foreign_keys_are_on` checks it |
| `npm run seed` while the app runs | The seed and the app could lock each other out (rule 37) | One transaction for the reset, and a 15 second busy timeout. The browser picks up new data on its next refresh |
| The instant board update | A refresh that lands during a move can overwrite the moved card, and a failed save can leave the board wrong | The move cancels in-flight deal queries before changing the cache, keeps a copy to restore on failure, and refreshes once the save ends. `pipeline.spec.ts` blocks the save to check the card goes back |
| Dragging in tests | Playwright's one-step mouse drag doesn't trigger dnd-kit | Most board tests use the keyboard (Space, arrow keys, Space). One test drags by mouse with `steps: 20` |
| Keyboard moves between columns | dnd-kit's default keyboard coordinates can skip or stick between columns | If the keyboard test shows it, use the multiple-containers coordinate getter from dnd-kit's own examples |
| dnd-kit's packages | dnd-kit now also has `@dnd-kit/react`, with a different API, and its docs lead with it | Stay with `@dnd-kit/core` and `@dnd-kit/sortable` as the spec chose (rule 41). Don't mix the two |
| Charts in Vitest | Recharts draws nothing in jsdom, which has no layout | Charts are checked in Playwright, not Vitest |
| Fonts with no internet | Fonts from Google's servers would fail offline | `@fontsource` packages (rule 33). `look.spec.ts` fails if any request leaves the computer |
| Browser opens too soon | `vite --open` could open the dashboard before the backend answers, above all on a first start that loads the sample data. The first load would then log errors in the console | `dev:web` waits with `wait-on` until the backend answers. The backend only answers once its start-up fill is done |
| First install | `npm install` doesn't set up Python | uv sets it up on the first `uv run`. That needs internet once, as does `npm install`. `docs/STATUS.md` says so |
| Chrome for tests | Playwright's `channel: 'chrome'` needs Google Chrome installed | `docs/STATUS.md` says so. Don't download Playwright's own Chromium |
| Building more than asked | Extra parts make the review harder and the code bigger | See "Kept out on purpose" |

### Gaps in the spec, and what this plan does

1. **Stage entry for a new deal.** Rule 10 says a new deal gets the timeline entry, but not its wording. It reads "Added at Proposal".
2. **Dashboard layout.** The spec says four tiles in a row, but the chosen mockup puts the follow-ups first, with the money panels to their right. The spec says the app follows the chosen mockup, so it does. All four headline figures are still there: open pipeline sits in the expected revenue panel, as in the mockup.
3. **Dashboard buttons.** The mockup has "Add contact" and "Add deal" in the dashboard header, so they're built.
4. **Organization timeline.** It shows activities logged on its contacts and on its deals. A deal's activity doesn't also appear on the organization of the deal's main contact.
5. **Stage entries can't be edited.** `PATCH` and `DELETE` on a stage entry return 409.
6. **Test ports.** `ACCOUNTABLE_API_PORT` is added, so Vite's proxy can reach the test backend. It's the only setting beyond `ACCOUNTABLE_DB`.

### Kept out on purpose

- Database migrations or Alembic. Rule 36 creates the tables from code.
- A form library, a CSS framework, generated API types, or a mocked network for Vitest.
- A service layer between `api.py` and `queries.py`, repository classes, base classes, generic CRUD helpers or dependency containers. A route calls its queries directly.
- ORM models. The spec chose SQLAlchemy Core, and queries return plain dicts.
- A `schemas.py`, a `rules.py` or a table file in every feature. Models live with their routes, rules only exist where there's logic, and the schema stays in `tables.py`.
- Pixel-by-pixel screenshot tests. The data changes with the date, so the comparison is by eye.
- Running end-to-end tests in parallel. One worker keeps them simple. The course has an optional step for speed later.

## Proof

`npm test` runs everything below and fails if any test fails. Nothing else needs to be running.

### How the end-to-end tests run

- `playwright.config.ts` uses `testDir: 'e2e'`, `workers: 1`, `channel: 'chrome'`, a 1440 by 900 window, and `baseURL: 'http://localhost:5180'`.
- Its `webServer` starts two servers, with `reuseExistingServer: false`, so a stale server is never used:
  - Backend: `uv run python -m backend.seed && uv run uvicorn backend.main:app --host 127.0.0.1 --port 8100`, with `env: { ACCOUNTABLE_DB: 'data/e2e.db' }`, ready at `http://127.0.0.1:8100/docs`. The seed runs first, so every run starts from fresh sample data.
  - Frontend: `npx vite --port 5180 --strictPort` in `frontend/`, with `env: { ACCOUNTABLE_API_PORT: '8100' }`.
- Every test uses the `test` from `e2e/fixtures.ts`. It listens for `console` messages of type error and for `pageerror`, and fails the test if there are any.
- A test that blocks a request on purpose calls `allowConsoleError(/\/move/)` first, because Chrome logs a failed request as a console error. The fixture ignores errors that match, and only in that test.
- To see the board change before the save returns, the test holds the `/move` request with `page.route` until it has checked the totals, then lets it through.
- Tests don't depend on each other. Each one makes the records it changes, with a unique name, or reads what it checks from the API.

### Backend: pytest (`backend/tests/`)

Each test gets its own database and a chosen "today".

`test_startup.py`

- `test_app_starts`
- `test_new_database_is_created_and_filled_with_sample_data`
- `test_existing_data_is_not_replaced_on_start`
- `test_data_is_kept_after_restart`: add a record, build a new app on the same file, read it back
- `test_foreign_keys_are_on`

`test_organizations.py`

- `test_add_and_list_with_contact_count_open_deal_count_and_open_value`
- `test_name_is_required`
- `test_get_includes_contacts_deals_and_delete_counts`
- `test_edit`
- `test_delete_without_deals_keeps_contacts_with_no_organization`
- `test_delete_with_deals_is_refused_with_409_and_changes_nothing`
- `test_unknown_id_is_404`

`test_contacts.py`

- `test_new_contact_starts_as_lead`
- `test_email_must_look_like_an_email`
- `test_list_includes_organization_name`
- `test_get_includes_deals_and_delete_counts`
- `test_delete_removes_its_activities_and_clears_it_from_deals`

`test_deal_rules.py` (plain functions, no database)

- `test_stage_change_sets_usual_probability`
- `test_stage_change_keeps_probability_sent_in_same_save`
- `test_won_or_lost_sets_close_date_to_today`
- `test_close_date_sent_with_won_is_kept`
- `test_back_to_open_stage_keeps_close_date`
- `test_same_stage_changes_nothing_and_adds_no_entry`
- `test_entry_reads_moved_from_or_added_at`
- `test_new_order_within_a_column`
- `test_new_order_into_another_column`
- `test_new_order_index_past_end_goes_to_bottom`

`test_deals.py`

- `test_organization_is_required`
- `test_new_deal_goes_to_top_of_its_column`
- `test_new_deal_gets_added_at_entry`
- `test_new_deal_at_won_makes_main_contact_customer`
- `test_probability_set_by_hand_is_kept_until_stage_changes`
- `test_move_applies_stage_rules_and_adds_entry_at_now`
- `test_won_deal_makes_main_contact_customer`
- `test_new_main_contact_on_won_deal_becomes_customer`
- `test_back_from_won_keeps_close_date_and_customer`
- `test_move_within_column_changes_only_positions_and_adds_no_entry`
- `test_move_to_other_column_renumbers_both_columns_without_gaps`
- `test_stage_change_in_form_puts_deal_at_top_of_new_column`
- `test_delete_removes_its_activities_including_stage_entries`

`test_activities.py`

- `test_log_on_contact_and_on_deal`
- `test_needs_exactly_one_of_contact_or_deal`
- `test_stage_type_cannot_be_logged_from_outside`
- `test_edit_and_mark_done_and_not_done`
- `test_stage_entries_cannot_be_edited_or_deleted`
- `test_deal_timeline_has_activities_and_stage_entries_newest_first`
- `test_contact_timeline_includes_deals_where_main_contact_naming_the_deal`
- `test_contact_timeline_follows_new_main_contact`
- `test_organization_timeline_has_contact_and_deal_activities_naming_each`

`test_dashboard_rules.py` (calls `build_dashboard()` on known rows, no database)

- `test_open_pipeline_and_expected_revenue_rounded`
- `test_by_stage_totals_for_open_stages`
- `test_months_are_this_month_and_the_eleven_before`
- `test_won_deal_counts_in_month_of_close_date`
- `test_won_deal_older_than_twelve_months_is_left_out`
- `test_win_rate_over_last_twelve_months`
- `test_win_rate_is_null_when_none_closed`
- `test_funnel_counts_stage_or_later_and_leaves_out_lost`
- `test_overdue_oldest_first_and_excludes_done`
- `test_upcoming_includes_today_and_day_seven_not_day_eight`
- `test_recent_is_ten_newest_including_stage_entries`

`test_dashboard.py`

- `test_dashboard_route_returns_every_part`

`test_seed.py`

- `test_counts_are_about_right`: 13 to 17 organizations, 36 to 44 contacts, 27 to 33 deals, 100 to 140 activities
- `test_every_contact_status_and_every_stage_is_present`
- `test_deal_values_are_5000_to_150000`
- `test_won_deals_spread_over_at_least_eight_of_the_last_twelve_months`
- `test_three_open_deals_are_late`
- `test_follow_ups_include_upcoming_overdue_and_done`
- `test_main_contacts_of_won_deals_are_customers`
- `test_stage_entries_end_at_each_deal_current_stage`
- `test_same_data_twice_on_the_same_day`
- `test_reset_empties_and_refills`
- `test_seed_on_a_new_file_creates_tables`

### Frontend: Vitest (beside the code in `frontend/src/`)

- `lib/format.test.ts`: `$12,500`, `$85K`, `$1.2M`, "Mar 14, 2026", "3 days ago", and `websiteUrl` adds `https://` only when it's missing
- `lib/stages.test.ts`: `isLate` is true for an open deal closing before today, false for today, false for Won or Lost
- `lib/board.test.ts`: `boardFigures` totals, expected revenue and share for each column, with no expected revenue for Won and Lost (rule 32). `moveCard` within a column and across columns
- `lib/deleteMessages.test.ts`: each message in the spec's Deleting table, with "1 activity" and "2 activities"
- `components/DataTable.test.tsx`: search filters on the shown text columns, heading click sorts up then down, empty line with its button
- `forms/DealForm.test.tsx`: picking a stage fills its probability, Won fills today, close date starts 30 days ahead, "Choose an organization" with no organization, main contact list order
- `forms/ContactForm.test.tsx`: status starts as lead, a bad email shows its message
- `components/ActivityForm.test.tsx`: starts as a Note at now, follow-up is optional, sends what was entered
- `components/Timeline.test.tsx`: shows entries in the order given, no edit or delete on stage entries, tick calls back, shows what each entry is on when asked
- `pages/dashboard/FollowUps.test.tsx`: "Nothing due this week" when empty, "Due today" for today, tick calls back

### End-to-end: Playwright (`e2e/`)

The number after each test is the success criterion in `docs/intent.md` it proves.

`shell.spec.ts`

- the sidebar has the five sections, each opens its page, the tab title changes (1, 7)

`first-start.spec.ts`

- lands on the dashboard with a greeting, and every section shows sample data (1)

`organizations.spec.ts`

- add, find by search, sort by name, edit, and delete one with no deals, which keeps its contacts (2)
- an organization with deals can't be deleted, and the dialog says why (2)
- its page shows its contacts, its deals and a timeline of both, and adds a contact and a deal with it filled in (3)

`contacts.spec.ts`

- add a lead, a qualified contact and a customer, search, sort, edit, delete (2)
- deleting a contact says how many activities go and deals are kept, then does it (2)
- the status chips filter the table and show counts (3)
- its page shows its organization as a link and its deals, with email and phone as `mailto:` and `tel:` links (3)

`deals.spec.ts`

- a deal can't be saved without an organization (2)
- add, search, sort, edit, delete with its activity count (2)
- a late deal shows the Late tag in the table (4)
- changing the stage in the form updates probability, and the deal tops its new column (4)

`persistence.spec.ts`

- a new record and an edit are still there after a refresh (2)
- `npm run seed` against the test database brings back the sample data, and the added record is gone (2)

`pipeline.spec.ts`

- keyboard move from Proposal to Negotiation sets probability to 75%, and the deals table shows both (4)
- moving to Won sets the close date to today and makes the main contact a customer (4)
- moving within a column, and dropping in the middle of another column, both stay after a refresh (4)
- the board's and the column's totals change as soon as the card drops, before the save returns (4)
- "Add deal" in a column starts the deal at that stage, at the top (4)
- late cards show the Late tag (4)
- a mouse drag with `steps: 20` moves a card (4)
- when the save is blocked with `page.route`, the card goes back and the message shows (4)
- a move adds "Moved from X to Y" to the deal's timeline and to recent activity (5)

`activities.spec.ts`

- an activity logged on a contact tops its timeline (5)
- an activity logged on a deal shows on the deal, its main contact and its organization (5)
- edit and delete an activity. Stage entries have no edit or delete (5)
- a follow-up due in 3 days shows under Next 7 days, and one dated yesterday under Overdue (5)
- marking done from a timeline takes it off the dashboard, and unticking brings it back (5)

`dashboard.spec.ts`

- the headline figures, months, funnel and follow-ups match `/api/dashboard` (6)
- each headline figure opens the screen behind it (6)
- winning a deal raises revenue won by its value and updates the win rate (6)
- a new follow-up appears, and ticking it on the dashboard removes it (5, 6)
- the line chart, bar chart and funnel are drawn, and hovering shows a month and figure (7)

`look.spec.ts`

- saves screenshots of the dashboard and the pipeline to `test-results/` for comparison with the chosen mockup (7)
- the three fonts are loaded (7)
- no request goes anywhere but this computer (7)

### By hand, before it's called done (criterion 8)

In Google Chrome, with the console open, after `npm run seed`:

- [ ] `npm run dev` opens the dashboard with sample data
- [ ] Every section and every record page, checked by eye against the brand and the chosen mockup
- [ ] Add, search, sort, edit and delete in each table, with each delete dialog's wording read
- [ ] Log, edit, tick, untick and delete activities from a contact and a deal
- [ ] Drag cards by mouse and by keyboard, within and between columns, to Won and to Lost
- [ ] Mark follow-ups done from the dashboard and from a timeline
- [ ] Stop and restart `npm run dev`, and see every change still there
- [ ] `npm run seed` brings the sample data back
- [ ] Every screen at 1280 and 1024 wide
- [ ] No errors in the console at any point
