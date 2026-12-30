This project will use the following high level technical stack:

1. Node.js 26, the current LTS (24 or later works) / TypeScript for the frontend, using React and Vite, in `frontend/`
2. Python 3.12 for the backend using uv, with FastAPI, in `backend/`, with `pyproject.toml` and `uv.lock` at the repo root

The frontend gets its data from the backend's JSON API. The backend keeps the data in a local SQLite database file, using SQLAlchemy Core with no raw SQL, and fills it with the sample data when the database is new.

Prefer popular, well-supported libraries to custom code, such as for the data tables, the charts and the drag-and-drop pipeline. Don't hand-roll what a mature library does well.

For now it runs locally. Later, Supabase will provide sign-in and the database, and the app will be deployed to Render.

Commands are npm scripts in a `package.json` at the repo root, with `frontend/` as an npm workspace, so they work the same on Mac, Linux and Windows:

- `npm run dev` starts the backend and the frontend together
- `npm test` runs all the tests and fails if any test fails
- `npm run check` runs every check and all the tests, and fails if any fails. `npm run check:quick` leaves out the end-to-end tests
- `npm run format` fixes the formatting
- `npm run seed` resets the database to the sample data

`docs/STATUS.md` says how to run the app. `README.md` is the course's own guide, so leave it as it is.

Testing will cover:

1. Unit tests for the frontend, using Vitest
2. Unit tests for the backend, using pytest
3. End-to-end tests of the whole app in a browser, in `e2e/`, using Playwright Test (`@playwright/test`) with the installed Google Chrome. They start the app themselves, so `npm test` needs nothing else running.

The tests use a database of their own, so running them never changes your data.

The checks are:

1. Prettier and ESLint for the frontend and the end-to-end tests. ESLint needs TypeScript 6 until typescript-eslint supports 7, so the root `package.json` has 6 for ESLint only, and `frontend/` has 7
2. ruff and ty for the backend
3. gitleaks for secrets, in the files and in git's history. A git-ignored `.env` is allowed, a committed one isn't
4. Unit test coverage of at least 80%, for the backend and the frontend separately

lefthook runs the checks, without the tests, before each commit. `npm install` sets it up through the `prepare` script, because npm 12 blocks lefthook's own install script.

GitHub Actions runs `npm run check:quick` on every push to any branch, on GitHub's Ubuntu runner. It leaves out the end-to-end tests to keep each run short, so they only run on your computer, in `npm run check` and `npm test`. gitleaks runs first, so a leaked secret fails the run straight away. gitleaks scans every branch, so a secret on one branch fails the runs on all of them until that branch is deleted.
