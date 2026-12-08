# Spec: the Accountable MVP

This spec turns `docs/intent.md` into requirements and a design that can be built. It follows the brand guidelines in `.claude/skills/brand/SKILL.md` and the technology in `docs/TECH_STACK.md`. Where the intent left something open, the choice made here is listed first, so it can be checked before anything is built.

## Choices made

### Agreed

1. **Stage colors.** The four open stages follow the brand's order: New is Sea Green, Qualified Marigold, Proposal Coral and Negotiation Cerulean. Won is Midnight and Lost is a muted grey. Raspberry is kept for things that need attention, such as late deals and overdue follow-ups. Won is Midnight rather than Sea Green, so no two stages share a color.
2. **The one command.** `npm run dev` starts everything. The first time, Node and uv need to be installed and `npm install` run once. From then on it's one command.
3. **The funnel.** Each stage's bar shows the value of the deals at that stage or a later one, counting open deals and deals won in the last 12 months. Lost deals are left out, because the app doesn't record how far they got before they were lost.
4. **Won and Lost columns.** They show every deal ever won or lost. After a year or two of use they'll get long and may need a time limit.
5. **White text on Raspberry and Cerulean.** The brand pairs them, but the contrast (3.6 and 4.0) is below the usual 4.5 for text of button size. Those buttons are filled with a darker shade of the color (`#B33553` and `#0E6E8E`), which passes and looks almost the same. Small tags use a light tint of the color with a darker shade of it for the text.

### Business rules

6. "Today" is the computer's own date. Late deals, overdue and upcoming follow-ups, the months on the dashboard and close dates set on Won or Lost all use it.
7. A follow-up due today counts as upcoming, shown as "Due today", not as overdue.
8. A deal is late when it's in an open stage and its close date is before today.
9. Stage changes are stored as a fourth type of activity, made only by the app. They appear in every timeline an ordinary activity would, can't be edited or deleted on their own, and go when their deal is deleted.
10. The stage rules live in the backend and apply however the stage changes: a drag on the board, the edit form or a new deal. The rules are a new probability, a close date on Won or Lost, the contact becoming a customer and the timeline entry.
11. In the deal form, picking a stage fills in its usual probability, and today's date for Won or Lost. Either can be changed before saving, and what's saved is kept.
12. A deal moved back from Won or Lost to an open stage keeps its close date, as the intent says. That date is in the past, so the deal shows as late straight away until its close date is changed.
13. A new deal, added from the table or a column, goes to the top of its column. So does a deal whose stage is changed in the edit form.
14. Saving a deal at Won with a main contact makes that contact a customer. That includes a deal added straight into Won and a won deal given a new main contact.
15. Every deal needs a close date. The add form fills in 30 days from today.
16. A deal won or lost counts in the month of its close date. "The last 12 months" means this month and the 11 before it.
17. Timelines are worked out from the current links. If a deal gets a new main contact, its activities move to the new contact's timeline.
18. A follow-up marked done stays in its timeline, ticked, and leaves the dashboard. It can be unticked from the timeline.
19. Activities can only be logged from a contact or a deal, as the intent says, not from an organization's page.

### Screens

20. Adding and editing happen in a form that opens over the page. Clicking a row opens the record's own page.
21. Tables show every row, with no pages of results, and search and sort in the browser. One salesperson's records fit easily.
22. Search looks at the text columns each table shows, such as a deal's name, organization and main contact.
23. A contact has one name field, not separate first and last names.
24. Industry is free text, and industries already used are suggested while typing.
25. An activity records the date and time it happened, starting at now. A follow-up is a date only.
26. Emails and phone numbers are plain links that open the computer's own email or phone app. That isn't an integration.
27. The dashboard's four headline figures are open pipeline, expected revenue, revenue won in the last 12 months and the win rate over the last 12 months.
28. The line chart shows revenue won each month, and the bar chart shows the number of deals won each month.
29. An organization's page has buttons to add a contact or a deal there, with the organization already filled in.
30. Money is in whole US dollars, shown like `$12,500`. Charts and column totals shorten large amounts to `$85K` or `$1.2M`.
31. Screens are designed for 1280px wide and up, and work down to 1024px. Below that the board scrolls sideways.
32. The Won and Lost columns show their number of deals and total value but not expected revenue, which would only repeat the total or show $0.

### Technical

33. The fonts are bundled with the app through the `@fontsource` packages, not loaded from Google's servers, so it works with no internet connection.
34. Colors, fonts and spacing are CSS variables in one file. Dark mode can be added later by giving them new values.
35. The data is one SQLite file, `data/accountable.db`, which git already ignores. The tests use their own file.
36. The tables are created from the code when the app starts. Database migrations come later, with Supabase.
37. `npm run seed` empties the tables and fills them again, so it works while the app is running.
38. The sample data's dates are worked out from the day it's loaded. A fixed random seed means it's the same every time it's loaded on the same day.
39. `npm run dev` opens the dashboard in the browser by itself.
40. The backend only listens on this computer (127.0.0.1), so no one else on the network can reach it.
41. Libraries: React Router, TanStack Query, TanStack Table, Recharts, dnd-kit (`@dnd-kit/core` and `@dnd-kit/sortable`), Radix UI, lucide-react icons and date-fns in the frontend; FastAPI, SQLAlchemy Core and Pydantic in the backend; concurrently to start both together.
42. Forms use plain React state, with no form library. Styles are plain CSS modules using the shared variables, with no CSS framework.

## Scope

In the MVP: the five sections (Dashboard, Organizations, Contacts, Deals and Pipeline), the four kinds of record, activities and follow-ups, the sample data, and the dev, test and seed commands. This is all as described in `docs/intent.md`.

Not in the MVP, as the intent says: sign-in and several users, dark mode, a phone layout, AI, email, calendar or phone integrations, other currencies, reports beyond the dashboard, tags or custom fields, changing the stages, and importing or exporting data.

One salesperson uses it on their own computer, in Google Chrome.

## Data

Four tables in SQLite, defined with SQLAlchemy Core. Every table has an `id` and `created_at` and `updated_at` times set by the app.

### Organization

| Field | Type | Rules |
| --- | --- | --- |
| `name` | text | Required |
| `website` | text | Optional. Shown as a link, with `https://` added if it's missing |
| `industry` | text | Optional |
| `notes` | long text | Optional |

### Contact

| Field | Type | Rules |
| --- | --- | --- |
| `name` | text | Required |
| `email` | text | Optional. Must look like an email address |
| `phone` | text | Optional |
| `job_title` | text | Optional |
| `organization_id` | link to Organization | Optional. Cleared if the organization is deleted |
| `status` | `lead`, `qualified` or `customer` | Required. Starts as `lead` |

### Deal

| Field | Type | Rules |
| --- | --- | --- |
| `name` | text | Required |
| `organization_id` | link to Organization | Required. An organization with deals can't be deleted |
| `contact_id` | link to Contact | Optional, the main contact. Cleared if the contact is deleted |
| `stage` | `new`, `qualified`, `proposal`, `negotiation`, `won` or `lost` | Required |
| `value` | whole US dollars | Required, 0 or more |
| `probability` | whole percent | Required, 0 to 100 |
| `close_date` | date | Required. Expected while open, actual once won or lost |
| `position` | whole number | Its place in its column on the board, 0 at the top |

### Activity

| Field | Type | Rules |
| --- | --- | --- |
| `type` | `note`, `call`, `email` or `stage` | Required. Only the app makes `stage` entries |
| `contact_id` | link to Contact | Exactly one of `contact_id` and `deal_id` is set. Deleted with its contact |
| `deal_id` | link to Deal | Deleted with its deal |
| `description` | long text | Required |
| `occurred_at` | date and time | Required. Starts at now |
| `follow_up_date` | date | Optional |
| `done` | yes or no | Starts as no. Only matters when there's a follow-up date |

SQLite only enforces links between tables when it's told to on each connection, so the backend turns that on every time it connects. The delete rules are also checked in code first, so each one returns a plain message.

## Business rules

### Stages

The open stages are New, Qualified, Proposal and Negotiation. Won and Lost are closed.

| Stage | Usual probability |
| --- | --- |
| New | 10% |
| Qualified | 25% |
| Proposal | 50% |
| Negotiation | 75% |
| Won | 100% |
| Lost | 0% |

Whenever a deal's stage changes, the backend does all of this in one step:

1. Sets the probability to the new stage's usual one, unless the same save sets a probability.
2. For Won or Lost, sets the close date to today, unless the same save sets a close date.
3. Adds a timeline entry such as "Moved from Proposal to Negotiation", at the moment of the change.
4. Puts the deal where it was dropped on the board, or at the top of its new column when the change came from the form.

Whenever a deal is saved at Won with a main contact, that contact's status becomes customer, including when the deal is first added at Won.

A deal moved back from Won or Lost to an open stage keeps its close date, and its contact stays a customer.

A probability changed by hand stays until the stage next changes. Moving a card up or down within its own column changes only the positions in that column and adds no timeline entry.

### Deleting

Each delete asks first, in a dialog that says what will happen:

| Deleting | What happens | Dialog says, for example |
| --- | --- | --- |
| Organization with deals | Not allowed | "Northwind Logistics has 3 deals, so it can't be deleted. Delete or move its deals first." Only a Close button |
| Organization with no deals | Deleted. Its contacts are kept, with no organization | "Delete Northwind Logistics? Its 4 contacts will be kept, with no organization." |
| Contact | Deleted with the activities logged on it. Deals where it's the main contact are kept, with no main contact | "Delete Dana Reyes? This also deletes 5 activities. 2 deals will be kept, with no main contact." |
| Deal | Deleted with its activities, including stage entries | "Delete Fleet tracking rollout? This also deletes 6 activities." |
| Activity | Deleted. Stage entries can't be deleted on their own | "Delete this activity?" |

The backend refuses to delete an organization that has deals, even if asked directly.

### Timelines

Every timeline lists the newest first, by when each activity happened.

- **Deal:** the activities logged on the deal, and its stage entries.
- **Contact:** the activities logged on the contact, and those on deals where they're the main contact now. Each one from a deal names the deal.
- **Organization:** the activities on its contacts and its deals. Each one names the contact or deal it's on.

### Follow-ups

- **Overdue:** not done, and the follow-up date is before today. Oldest first.
- **Upcoming:** not done, and the follow-up date is today or in the next 7 days. Soonest first.
- A follow-up can be marked done on the dashboard or in any timeline it appears in. Once done it leaves the dashboard.

### Figures

- **Expected revenue of a deal:** its value times its probability.
- **Open pipeline:** the total value of open deals.
- **Expected revenue:** the total expected revenue of open deals, rounded to the dollar.
- **Board columns:** each open column shows its number of deals, total value and expected revenue. Won and Lost show their number of deals and total value.
- **Revenue won by month:** the total value of deals won, by the month of their close date, for this month and the 11 before it.
- **Deals won by month:** the number of deals won, by the same months.
- **Win rate:** deals won divided by deals won or lost, among those closed in the last 12 months. If none have closed, it shows "No deals closed yet".
- **Funnel:** for each of New, Qualified, Proposal, Negotiation and Won, the number and total value of deals at that stage or a later one. This counts open deals and deals won in the last 12 months.
- **Recent activity:** the 10 newest activities of any type, including stage entries.

## Screens

### Layout

- A sidebar on the left with the Accountable name and the five sections, each with an icon. The current section is highlighted.
- Each page has its title at the top, with a short line under it (such as "42 contacts") and its main button on the right (such as "Add contact").
- Content sits in white panels on the light grey page.
- Every table has a search box, headings you click to sort, an add button, and edit and delete on each row.
- The browser tab shows the page, such as "Deals | Accountable".

### Dashboard

The landing page, at `/`.

- **Greeting:** a short line in Instrument Serif, such as "Good morning", with today's date.
- **Headline figures:** four tiles in a row: open pipeline (with its number of deals), expected revenue, revenue won in the last 12 months (with its number of deals), and the win rate. Each tile links to the screen behind it.
- **Revenue won:** a line chart over the last 12 months, with a soft fill under the line.
- **Deals won:** a bar chart of the number won each month, over the same months.
- **Pipeline funnel:** a bar per stage, from New down to Won, in the stage colors, with each one's value and number of deals.
- **Follow-ups:** two lists, Overdue and Next 7 days. Each one shows its description, the contact or deal it's on (as a link), its date and a tick box to mark it done. A ticked follow-up fades out of the list. If there are none, it says "Nothing due this week".
- **Recent activity:** the 10 newest activities, each with its type's icon, its description, what it's on (as a link) and how long ago it happened.
- Hovering over a chart shows the exact month and figure.

### Organizations

Table at `/organizations`: name, industry, website, number of contacts, number of open deals and open value. Each row has edit and delete.

Page at `/organizations/:id`:

- Name, industry, website and notes, with edit and delete buttons.
- Its open pipeline and revenue won, as two small figures.
- Its contacts, with an "Add contact" button.
- Its deals, each with its stage tag, value and close date, with an "Add deal" button.
- Its timeline.

### Contacts

Table at `/contacts`: name, job title, organization, status, email and phone. Above the table are filter chips: All, Lead, Qualified and Customer, each with its count.

Page at `/contacts/:id`:

- Name, job title, status, email, phone and organization (as a link), with edit and delete buttons.
- The deals where they're the main contact.
- Their timeline, with the "Log activity" form at the top.

### Deals

Table at `/deals`: name, organization, main contact, stage, value, probability, expected revenue and close date. A late deal's close date is in dark Raspberry with a "Late" tag next to it.

Page at `/deals/:id`:

- Name, stage, value, probability, expected revenue, close date, organization and main contact (as links), with edit and delete buttons.
- A row of the six stages, with the deal's stage marked. It's there to show progress and isn't clicked.
- Its timeline, with the "Log activity" form at the top.

The deal form has a select for the organization (required) and one for the main contact. The main contact list shows the organization's contacts first, then everyone else, then "No main contact".

### Pipeline

The board at `/pipeline`:

- Above the board are the total value, expected revenue and number of the open deals.
- There are six columns, one per stage, in order. Each column's header has its color, its name and its figures, plus an "Add deal" button that opens the deal form at that stage.
- Each card shows the deal's name, organization, value, close date and main contact. A late card has a "Late" tag. Clicking a card opens the deal's page.
- Cards can be dragged to any place in any column, by mouse or keyboard. The card stays where it's dropped, and every figure on the board changes at once. The save happens in the background. If it fails, the card goes back and a message says the move wasn't saved.

### Logging an activity

The form at the top of a contact's or deal's timeline:

- A choice of Note, Call or Email.
- The description.
- When it happened, starting at now.
- An optional follow-up date.
- A "Log activity" button.

Each timeline entry shows:

- An icon for its type and its description.
- When it happened, such as "3 days ago", with the exact date and time on hover.
- What it's on, in contact and organization timelines.
- A follow-up tag with its date and a tick box, if it has one.
- Edit and delete, except for stage entries.

### Messages and empty screens

- Forms show what's wrong next to the field, such as "Choose an organization".
- When something can't be saved or loaded, a short message says so, such as "Couldn't save the deal. Try again."
- An empty table or timeline says so in a line with a button to add the first one, such as "No deals yet." and "Add deal".

## Look and feel

The brand guidelines come first. Within them, the app follows the chosen mockup.

### Chosen mockup

`docs/mockups/chosen.html`, with screenshots in `chosen-dashboard.png` and `chosen-pipeline.png`. It joins two of the three mockups, because the dashboard of one and the pipeline of another were preferred:

- **Dashboard and sidebar from mockup B, Today first.** A white sidebar floats on the page. The dashboard leads with the follow-ups, overdue beside the next 7 days, with expected revenue, revenue won and win rate to their right. Below them sit the two charts for the last 12 months, the funnel drawn as a funnel, and recent activity in two columns.
- **Pipeline from mockup C, Instrument panel.** A Midnight panel at the top holds the title, open value, expected revenue, the Add deal button and a strip of the open stages sized by value. Below it, each open column shows its total, expected value and share of the pipeline, and its cards show the probability, close date and contact. Won and Lost are narrower columns of small cards.
- Every page uses B's sidebar, so the pipeline has it too, in place of C's narrow rail. On a late card, the Late tag stands in for the calendar icon, so the card fits the narrower column.
- The ticked follow-up on the dashboard and the picked-up card on the pipeline each show a single moment. Once ticked, a follow-up leaves the dashboard, as rule 18 says.

### Fonts

All three fonts are bundled with the app.

| Use | Font |
| --- | --- |
| Headings, labels and body text | Instrument Sans |
| The dashboard greeting and empty screens | Instrument Serif |
| Money, figures, percentages and dates in tables and cards | JetBrains Mono |

Sizes: 12px for small labels, 14px for body text and tables, 16px for form fields, 20px for panel titles, 28px for page titles and 32px for the headline figures.

### Colors

| Name | Hex | Used for |
| --- | --- | --- |
| Sea Green | `#06D6A0` | Primary buttons (Midnight text), the active section, the revenue line, New |
| Marigold | `#FFC145` | The deals won bars, Qualified |
| Coral | `#F78C6B` | Proposal |
| Cerulean | `#118AB2` | Negotiation, information, the focus ring |
| Raspberry | `#EF476F` | Late deals and overdue follow-ups. The delete button uses its darker shade with white text |
| Midnight | `#073B4C` | Text, Won |
| Muted ink | `#456C79` | Secondary text and chart axes |
| Page | `#F0F4F5` | The page background |
| Panel | `#FFFFFF` | Panels, cards, tables and dialogs |

Sea Green, Marigold and Coral are too bright for text on light backgrounds, and so are Raspberry and Cerulean for small text. These darker shades are used for text instead. Each has a contrast of at least 4.5 on white, on the page grey and on its own tint.

| Color | Tint (for tags) | Text shade |
| --- | --- | --- |
| Sea Green | `#DAF9F1` | `#037658` |
| Marigold | `#FFF6E3` | `#8C6A26` |
| Coral | `#FEEEE9` | `#A15B46` |
| Cerulean | `#DBEDF3` | `#0E6E8E` |
| Raspberry | `#FDE3E9` | `#B33553` |
| Lost grey | `#E6EBED` | `#456C79` |

### Stage and status colors

| Stage | Color |
| --- | --- |
| New | Sea Green |
| Qualified | Marigold |
| Proposal | Coral |
| Negotiation | Cerulean |
| Won | Midnight |
| Lost | Lost grey |

| Contact status | Color |
| --- | --- |
| Lead | Coral |
| Qualified | Marigold |
| Customer | Sea Green |

### Shapes and details

- **Panels:** rounded (12px), with no outline and at most a very soft shadow. There are no colored stripes on one edge and no line across the top of the page.
- **Tags:** fully rounded, using a tint with its text shade.
- **Buttons and fields:** 8px corners.
- **Late cards and rows:** marked with a Raspberry "Late" tag, not a stripe or a colored border.
- **Gradients:** only the soft fill under the revenue line.
- **Tables:** 44px rows with a light tint on hover. Money and figures are right-aligned, in JetBrains Mono.
- **Focus:** keyboard focus always shows a Cerulean ring.

### Words

Plain business English, short labels and no exclamation marks.

- Buttons: "Add deal", "Save", "Cancel", "Delete", "Log activity", "Mark done".
- Money always shows its currency, like `$12,500`.
- Dates read like "Mar 14, 2026". Recent times read like "3 days ago".

## How it's built

### Parts

- `backend/`: the FastAPI app. It serves JSON under `/api`, keeps the data with SQLAlchemy Core, and holds the business rules and the dashboard figures. Code that depends on today's date takes the date as an input, so tests can choose it.
- `frontend/`: the React app, built with Vite and TypeScript. The Vite dev server passes `/api` requests to the backend.
- `e2e/`: the Playwright tests.
- `data/`: the SQLite file, which git ignores.

### API

All requests and replies are JSON. Dates look like `2026-11-23`. Problems come back with a plain `detail` message: 404 when a record doesn't exist, 409 when a delete isn't allowed, and 422 when a field is wrong.

| Request | What it does |
| --- | --- |
| `GET /api/organizations` | All organizations, each with its number of contacts, number of open deals and open value |
| `POST /api/organizations` | Adds one |
| `GET /api/organizations/{id}` | One, with its contacts, its deals and the counts its delete dialog needs |
| `PATCH /api/organizations/{id}` | Changes it |
| `DELETE /api/organizations/{id}` | Deletes it, or refuses with 409 if it has deals |
| `GET /api/organizations/{id}/timeline` | Its timeline |
| `GET /api/contacts` | All contacts, each with its organization's name |
| `POST /api/contacts` | Adds one |
| `GET /api/contacts/{id}` | One, with its organization, its deals and the counts its delete dialog needs |
| `PATCH /api/contacts/{id}` | Changes it |
| `DELETE /api/contacts/{id}` | Deletes it and its activities, and clears it from its deals |
| `GET /api/contacts/{id}/timeline` | Its timeline |
| `GET /api/deals` | All deals, each with its organization's and main contact's names |
| `POST /api/deals` | Adds one, at the top of its column, applying the stage rules |
| `GET /api/deals/{id}` | One, with its organization, its main contact and its number of activities |
| `PATCH /api/deals/{id}` | Changes it, applying the stage rules if the stage changes |
| `POST /api/deals/{id}/move` | Moves it to a stage and a place in that column: `{"stage": "proposal", "index": 2}` |
| `DELETE /api/deals/{id}` | Deletes it and its activities |
| `GET /api/deals/{id}/timeline` | Its timeline |
| `POST /api/activities` | Logs an activity on one contact or one deal |
| `PATCH /api/activities/{id}` | Changes it, or marks its follow-up done or not done |
| `DELETE /api/activities/{id}` | Deletes it, unless it's a stage entry |
| `GET /api/dashboard` | Every dashboard figure, chart and list in one reply |

### Frontend

- **Pages:** React Router, with one route for each table, each record's page, the board and the dashboard.
- **Data:** TanStack Query loads data and keeps it fresh. After any change, the lists it affects are loaded again, so every screen agrees. The board updates at once when a card drops, then saves.
- **Tables:** TanStack Table, for sorting and search.
- **Charts:** Recharts.
- **The board:** dnd-kit's sortable lists, which support both the mouse and the keyboard.
- **Dialogs, menus and tooltips:** Radix UI.
- **Icons:** lucide-react.
- **Dates:** date-fns.
- **Board figures:** worked out in the browser from the deals, so they change the moment a card moves. The dashboard's figures come from the backend.

### Commands

The npm scripts in the root `package.json` work the same on Mac, Linux and Windows. They use `uv run` for Python and `concurrently` to start both parts, with no shell-specific syntax.

- `npm install`, once: installs everything the frontend and tests need. uv sets up Python by itself on first use.
- `npm run dev`: starts the backend on port 8000 and the frontend on port 5173, then opens the dashboard in the browser. If the database is missing or empty, it's created and filled with the sample data first.
- `npm test`: runs the Vitest, pytest and Playwright tests, and fails if any test fails.
- `npm run seed`: empties the database and fills it with fresh sample data.

The database file comes from the `ACCOUNTABLE_DB` setting, which defaults to `data/accountable.db`. The tests set their own file and ports, so they never touch real data and can run while the app is open.

### Tests

- **pytest:** the stage rules, deletes, timelines, follow-ups, every dashboard figure and the shape of the sample data, run against a test database on chosen dates.
- **Vitest:** money and date formats, the board's figures, the late check, and the main components.
- **Playwright:** the flows a salesperson follows, one for each success criterion, in the installed Google Chrome. The tests start the app themselves with a test database, and fail on any error in the browser's console.

The exact list of tests belongs in `docs/plan.md`.

## Sample data

Our business sells business software (subscriptions and setup work) to other companies. The sample data is made by a Python script, from handwritten lists of made-up names, with a fixed random seed. All the dates are worked out from the day it's loaded.

- **About 15 organizations** in industries such as logistics, healthcare, retail, manufacturing, finance, education, hospitality, construction, legal and media. Each has a website and a line of notes.
- **About 40 contacts:** about 15 leads, 10 qualified and 15 customers. Most belong to an organization and a few don't. Everyone who's the main contact on a won deal is a customer.
- **About 30 deals,** worth $5,000 to $150,000 each, with names like "Fleet tracking rollout" or "Annual subscription renewal":
  - About 12 won, spread across the last 12 months so every chart has a shape.
  - About 5 lost over the same months.
  - About 13 open across the four open stages. Most close in the next few months and 3 are late.
  - Most use their stage's usual probability. A couple are set by hand.
- **About 120 activities:** notes, calls and emails with realistic descriptions, spread across contacts and deals. They also include stage entries that match each deal's path to its stage. About 5 follow-ups are due in the next 7 days, about 4 are overdue, and a few are done.

## Success criteria and where they're met

| Criterion in `docs/intent.md` | Met by |
| --- | --- |
| 1. One command, lands on the dashboard with sample data | Commands, Sample data |
| 2. Add, search, sort, edit and delete, kept after refresh and restart, delete rules, reset | Data, Deleting, Screens, Commands |
| 3. Status filter, linked records, organization timeline | Contacts, Organizations, Timelines |
| 4. Dragging changes stage and probability, close date and customer rules, positions kept, live totals, add in a column, late deals | Stages, Pipeline, Figures |
| 5. Timelines newest first with stage entries, deal activities on the contact, follow-ups on the dashboard | Timelines, Follow-ups, Dashboard |
| 6. Dashboard figures match the data | Figures, Dashboard |
| 7. Sharp, modern, on brand, with a line chart, a bar chart and a pipeline visual | Look and feel, Dashboard |
| 8. Used end to end in a real browser with no console errors | Tests, plus a person checking every screen by hand before it's called done |

## Later

- When sign-in arrives with Supabase, the data moves to Postgres. Using SQLAlchemy Core, with no raw SQL, keeps that move small.
- Dark mode only needs new values for the color variables.
