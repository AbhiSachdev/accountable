# Spec: Accountable

This file describes the whole product as it stands today: what it does, how it looks and how it's built. It's the authority on what Accountable should do. When a change alters the product, this file changes with it, on the same branch.

The brand guidelines are in `.claude/skills/brand/SKILL.md` and the technology is in `docs/TECH_STACK.md`.

## The product

### Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

### What Accountable is

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it's a complete sales CRM for one person, running on their own computer. Think of it as a private Salesforce that does the everyday CRM essentials really well. It should feel sharp, modern and professional, and be a pleasure to use.

It has five sections:

- **Dashboard**, the landing page: how sales are going, and what needs doing next.
- **Organizations**: the companies we do business with.
- **Contacts**: the people we deal with, including leads and customers.
- **Deals**: the potential sales, with each one's stage, value and close date.
- **Pipeline**: the deals as cards on a board, one column per stage.

### Who uses it

One salesperson, every day, on their own laptop or desktop computer, in Google Chrome. No other systems are involved.

### What always holds

- One documented command starts it, on Mac, Linux and Windows.
- Once installed, it needs no internet connection, and nothing is fetched from outside the computer.
- Every change is kept. It's still there after a browser refresh and after a restart.
- One documented command resets the data to the sample data.

### What it doesn't do

- Sign-in, user accounts, several people sharing the same data, or a record of who did what
- Use from any computer other than the one it runs on
- Following the computer's own dark mode setting, or a layout for phones
- AI features
- Email, calendar or phone integrations
- Currencies other than US dollars
- Reports beyond the dashboard
- Tags, custom fields, or changes to the pipeline stages
- Importing or exporting data

## Data

There are four kinds of record, each in its own table. Every table also has an `id`, and `created_at` and `updated_at` times set by the app. Optional text that's left out is stored as empty text.

### Organization

A company we do business with. It has many contacts and many deals.

| Field | Type | Rules |
| --- | --- | --- |
| `name` | text | Required |
| `website` | text | Optional. Shown as a link, with `https://` added if it's missing |
| `industry` | text | Optional. Free text |
| `notes` | long text | Optional |

### Contact

A person we deal with. A lead is a contact with the lead status, so there's no separate list of leads.

| Field | Type | Rules |
| --- | --- | --- |
| `name` | text | Required. One field, not separate first and last names |
| `email` | text | Optional. Must look like an email address |
| `phone` | text | Optional |
| `job_title` | text | Optional |
| `organization_id` | link to Organization | Optional. Cleared if the organization is deleted |
| `status` | `lead`, `qualified` or `customer` | Required. Starts as `lead` |

### Deal

A potential sale.

| Field | Type | Rules |
| --- | --- | --- |
| `name` | text | Required |
| `organization_id` | link to Organization | Required. An organization with deals can't be deleted |
| `contact_id` | link to Contact | Optional, the main contact. Cleared if the contact is deleted |
| `stage` | `new`, `qualified`, `proposal`, `negotiation`, `won` or `lost` | Required |
| `value` | whole US dollars | Required, 0 or more |
| `probability` | whole percent | Required, 0 to 100. The chance that the deal closes |
| `close_date` | date | Required. Expected while open, actual once won or lost |
| `position` | whole number | Its place in its column on the board, 0 at the top |

### Activity

Something that happened, or needs to happen, with a contact or a deal.

| Field | Type | Rules |
| --- | --- | --- |
| `type` | `note`, `call`, `email` or `stage` | Required. Only the app makes `stage` entries |
| `contact_id` | link to Contact | Exactly one of `contact_id` and `deal_id` is set. Deleted with its contact |
| `deal_id` | link to Deal | Deleted with its deal |
| `description` | long text | Required |
| `occurred_at` | date and time | Required. When it happened |
| `follow_up_date` | date | Optional |
| `done` | yes or no | Starts as no. Only matters when there's a follow-up date |

## Business rules

"Today" is the computer's own date, everywhere it's used.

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

The backend applies these rules however a stage changes: a drag on the board, the edit form or a new deal. It does all of this in one step:

1. Sets the probability to the new stage's usual one, unless the same save sets a probability.
2. For Won or Lost, sets the close date to today, unless the same save sets a close date.
3. Adds a stage entry to the timeline at that moment, such as "Moved from Proposal to Negotiation". A new deal's entry reads "Added at Proposal".
4. Puts the deal where it was dropped on the board. A new deal, or one whose stage was changed in the form, goes to the top of its column.

Also:

- Whenever a deal is saved at Won with a main contact, that contact becomes a customer. That includes a deal added straight into Won and a won deal given a new main contact.
- A probability set by hand stays until the stage next changes.
- A deal moved back from Won or Lost to an open stage keeps its close date, and its contact stays a customer. If that date is in the past, the deal shows as late until the date is changed.
- Moving a card up or down within its own column changes only the positions in that column and adds no timeline entry.
- A deal is **late** when it's in an open stage and its close date is before today.

### Deleting

Each delete asks first, in a dialog that says what will happen. Parts that don't apply, such as "0 contacts", are left out.

| Deleting | What happens | Dialog says, for example |
| --- | --- | --- |
| Organization with deals | Not allowed | "Northwind Logistics has 3 deals, so it can't be deleted. Delete or move its deals first." Only a Close button |
| Organization with no deals | Deleted. Its contacts are kept, with no organization | "Delete Northwind Logistics? Its 4 contacts will be kept, with no organization." |
| Contact | Deleted with the activities logged on it. Deals where it's the main contact are kept, with no main contact | "Delete Dana Reyes? This also deletes 5 activities. 2 deals will be kept, with no main contact." |
| Deal | Deleted with its activities, including stage entries | "Delete Fleet tracking rollout? This also deletes 6 activities." |
| Activity | Deleted | "Delete this activity?" |

The backend refuses to delete an organization that has deals, even if asked directly.

### Timelines

Every timeline lists the newest first, by when each activity happened.

- **Deal:** the activities logged on the deal, and its stage entries.
- **Contact:** the activities logged on the contact, and everything on deals where they're the main contact now. Each one from a deal names the deal.
- **Organization:** everything on its contacts and its deals. Each one names the contact or deal it's on.

Timelines are worked out from the current links. If a deal gets a new main contact, its activities move to the new contact's timeline.

Activities are logged from a contact or a deal, not from an organization. Stage entries are made only by the app. They can't be edited, or deleted on their own.

### Follow-ups

An activity with a follow-up date is a follow-up until it's marked done.

- **Overdue:** not done, and the follow-up date is before today. Oldest first.
- **Upcoming:** not done, and the follow-up date is today or in the next 7 days. Soonest first. One due today is upcoming, not overdue.
- A follow-up can be marked done on the dashboard or in any timeline it appears in. It then leaves the dashboard and stays in its timelines, ticked. It can be unticked from a timeline.

### Figures

"The last 12 months" means this month and the 11 before it. A won or lost deal counts in the month of its close date.

- **Expected revenue of a deal:** its value times its probability.
- **Open pipeline:** the total value of open deals.
- **Expected revenue:** the total expected revenue of open deals, rounded to the dollar.
- **Revenue won and deals won:** the total value and the number of deals won in the last 12 months, in total and for each month.
- **Win rate:** deals won divided by deals won or lost in the last 12 months, as a whole percent. If none have closed, it shows "No deals closed yet".
- **Funnel:** for each of New, Qualified, Proposal, Negotiation and Won, the number and total value of deals at that stage or a later one. This counts open deals and deals won in the last 12 months. Lost deals are left out, because the app doesn't record how far they got.
- **Recent activity:** the 10 newest activities of any type, including stage entries.
- **Board columns:** each open column has its number of deals, total value, expected revenue and share of the open pipeline. Won and Lost cover every deal ever won or lost, and have only a number and a total value.
- **An organization's figures:** its open pipeline, and all the revenue it has ever won.

## Screens

### Layout

- A sidebar floats on the left, with the Accountable name, its mark and the five sections, each with an icon. The current section is highlighted. The dark mode switch is at the bottom.
- Each page has its title at the top, usually with a short line under it (such as "42 contacts") and its buttons on the right.
- Content sits in panels: white on a light grey page, or black on a dark blue page in dark mode.
- The browser tab shows the page or the record's name, such as "Deals | Accountable".
- Screens are designed for 1280px wide and up, and work down to 1024px. In narrower windows the board and wide tables scroll sideways, and the dashboard and record pages stack into one column.

### Dark mode

- A switch labeled "Dark mode", with a moon icon, turns it on and off. It's in the sidebar, so it's on every page.
- The app starts in light mode, whatever the computer's own setting is.
- Everything on screen changes at once, with no reload, so nothing typed is lost.
- The choice is remembered after a refresh and after a restart. It's kept in the browser and isn't part of the data, so going back to the sample data doesn't change it.
- If the app is open in two tabs, the other tab changes when it's refreshed.
- A page opens in the chosen mode, with no flash of the other one.
- Every section follows the mode, and so do the charts, dialogs, messages and tooltips, and the browser's own parts, such as date pickers, drop-down lists and scroll bars.

### Tables

Organizations, Contacts and Deals each open on a table:

- A search box looks at the table's text columns, and not at figures or dates.
- Clicking a heading sorts by it, and clicking again reverses the order. Stage and status sort in their own order, not by the alphabet.
- Every row is shown, with no pages of results.
- Clicking a row opens the record's page. Links in a row open what they name.
- Each row has edit and delete, and the page has an add button.

### Forms

- Adding and editing a record happen in a form that opens over the page, with Save and Cancel.
- What's wrong shows next to the field, such as "Choose an organization".
- **Organization form:** industries already used are suggested while typing.
- **Contact form:** the organization can be left as "No organization".
- **Deal form:**
  - The main contact list shows the organization's contacts first, then everyone else, then "No main contact".
  - Picking a stage fills in its usual probability, and today's date for Won or Lost. Either can be changed before saving, and what's saved is kept.
  - A new deal starts at New with a close date 30 days from today. One started at Won or Lost has today's date.

### Dashboard

The landing page, at `/`.

- **Header:** a greeting for the time of day with today's date, such as "Good morning. Monday, December 7", and buttons to add a contact or a deal.
- **Follow-ups:** two lists side by side, Overdue and Next 7 days, each with its count.
  - Each follow-up shows a tick box, its description, the contact or deal it's on (as a link) and when it's due, such as "3 days late", "Due today", "Tomorrow" or "Dec 14".
  - A ticked follow-up is saved at once. It stays in place, crossed out, while it fades away.
  - If there are none at all, the panel says "Nothing due this week."
- **Money:** three tiles to the right of the follow-ups. Each one opens the screen behind it.
  - Expected revenue, the largest, opens the Pipeline. It also shows the open pipeline with its number of deals, and a bar and a legend of the open value at each stage.
  - Revenue won, with its number of deals, opens Deals.
  - Win rate, with the numbers won and lost, opens Deals.
- **The last 12 months:** a line chart of revenue won each month, with its highest month labeled, above a bar chart of the number of deals won each month. The months line up. Hovering shows the exact month and figure. A hidden table gives the same figures to screen readers.
- **Pipeline funnel:** a centered bar per stage, from New down to Won, in the stage colors, with each one's number of deals and value. Each bar's width follows its value, down to a minimum that keeps its text readable.
- **Recent activity:** in two columns, each entry with how long ago it happened, its type's icon, its description and what it's on (as a link).

### Organizations

Table at `/organizations`: name, industry, website, number of contacts, number of open deals and open value. It starts in name order.

Page at `/organizations/:id`:

- Name, industry, website and notes, with edit and delete buttons.
- Its open pipeline and revenue won.
- Its contacts, each with their job title and status, and an "Add contact" button.
- Its deals, each with its stage, value and close date, and an "Add deal" button. Late deals are marked.
- Its timeline.

Both add buttons fill in the organization.

### Contacts

Table at `/contacts`: name, job title, organization, status, email and phone. It starts in name order. Beside the search box are filter chips: All, Lead, Qualified and Customer, each with its count.

Page at `/contacts/:id`:

- Name, job title, status, email, phone and organization (as a link), with edit and delete buttons.
- The deals where they're the main contact, each with its stage, value and close date.
- Their timeline, with the "Log activity" form at the top.

Emails and phone numbers are links that open the computer's own email or phone app. Websites open in a new tab.

### Deals

Table at `/deals`: name, organization, main contact, stage, value, probability, expected revenue and close date. A late deal's close date is in the Raspberry text shade with a "Late" tag next to it.

Page at `/deals/:id`:

- A row of the six stages, with the deal's own marked and the ones before it tinted. It shows progress and isn't clicked. A lost deal has no stages tinted.
- Stage, value, probability, expected revenue, close date, organization and main contact (as links), with edit and delete buttons. A late deal is marked as in the table.
- Its timeline, with the "Log activity" form at the top.

### Pipeline

The board at `/pipeline`:

- **Header:** a Midnight panel with the number of open deals, their total value and expected revenue, an "Add deal" button, and a strip of the open stages sized by value, each with its share.
- **Columns:** six, one per stage, in order. Each has its color, name and number of deals, its total value, and an "Add deal" button that opens the deal form at that stage. Open columns also show their expected revenue and a bar for their share of the pipeline. Won and Lost are narrower and say "All time".
- **Open cards:** the deal's name, value, organization, probability, close date and its main contact's initials. A late card has its date in the Raspberry text shade and a "Late" tag.
- **Won and Lost cards:** smaller, with the deal's name, close date and value.
- **Opening a deal:** click its card, or press Enter on it.
- **Moving a card:** drag it to any place in any column, by mouse or keyboard. On the keyboard, Space picks it up, the arrow keys move it, Space drops it and Escape puts it back. Moves are announced to screen readers.
- **Saving a move:** the card stays where it's dropped, and every figure on the board changes at once, before the save finishes. If the save fails, the card goes back and a message says "The move wasn't saved."

### Activities and timelines

The "Log activity" form at the top of a contact's or deal's timeline has:

- A choice of Note, Call or Email.
- The description.
- When it happened, starting at now. If it isn't changed, the activity gets the time it's saved.
- An optional follow-up date.

Each timeline entry shows:

- An icon for its type, and its description.
- When it happened, such as "3 days ago", with the exact date and time on hover.
- What it's on, in contact and organization timelines.
- A tick box and a tag with its follow-up date, if it has one. The tag is Raspberry when overdue, and reads "Due today" on the day.
- Edit and delete, except for stage entries.

### Messages and empty screens

- **A failed save:** a message in the corner of the screen says so, such as "Couldn't save the deal. Try again." It goes after a few seconds or when dismissed. A form stays open with what was typed, and the rest of the screen goes back to what's really saved.
- **A failed load:** one message says "Couldn't load the data. Check the app is running, then try again.", even if several lists fail together.
- **An empty table:** it says so with a button to add the first record, such as "No deals yet." and "Add deal".
- **An empty timeline:** it says "Nothing logged yet."
- **A search with no results:** it says so, such as "Nothing matches “acme”."
- **A record that doesn't exist:** its page says "This deal doesn't exist. It may have been deleted." with a link back to the table.

## Look and feel

The brand guidelines come first. The dashboard and pipeline were designed in `docs/mockups/chosen.html`, in light mode, with screenshots beside it. Dark mode has the same layout, fonts, sizes and shapes, and changes only the colors.

### Fonts

| Use | Font |
| --- | --- |
| Headings, labels and body text | Instrument Sans |
| The dashboard greeting and empty screens | Instrument Serif |
| Money, figures, percentages, chart labels, and dates on cards and the dashboard's follow-ups | JetBrains Mono |

All three are bundled with the app, so they work with no internet connection.

Main sizes: 12px and 13px for small labels, 14px for body text and tables, 16px for form fields, 18px for panel titles, 20px for dialog titles, 28px for page titles and 40px for the greeting. On the dashboard, expected revenue is 44px and the other figures are 28px.

### Colors

These are the same in both modes:

| Name | Hex | Used for |
| --- | --- | --- |
| Sea Green | `#06D6A0` | Primary buttons (Midnight text), ticked boxes, the revenue line, New |
| Marigold | `#FFC145` | The deals won bars, Qualified |
| Coral | `#F78C6B` | Proposal |
| Cerulean | `#118AB2` | Negotiation, the focus ring |
| Raspberry | `#EF476F` | Things that need attention: late deals, overdue follow-ups and deleting. Always shown as its tint or its text shade, except on the delete button, below |
| Midnight | `#073B4C` | The pipeline header, with white text and Sea Mist secondary text |
| Lost grey | `#8FA7AE` | Lost |

These change with the mode:

| Used for | Light mode | Dark mode |
| --- | --- | --- |
| The page background | `#F0F4F5` | `#04232E` |
| Panels, cards, tables and dialogs | White `#FFFFFF` | Black `#000000` |
| Text | Midnight `#073B4C` | Sea Mist `#CDD8DB` |
| Secondary text and chart axes | Muted ink `#456C79` | Lost grey `#8FA7AE` |
| Field outlines | Sea Mist `#CDD8DB` | Muted ink `#456C79` |
| Lines between rows and across the charts | `#E6EBED` | `#2B3234` |
| The tint on hover | `#F5F8F9` | `#021217` |
| Won, messages, tooltips, and the chosen filter chip and activity type | Midnight, with white text | Sea Mist, with Midnight text |

The bright colors are hard to read as small text, so tags pair a tint with a text shade. In light mode the tint is light and the text shade is darker than the color. In dark mode the tint is dark and the text shade is lighter. The text shade is also used for text on its own, such as Cerulean for links and Sea Green for the current section.

| Color | Light tint | Light text shade | Dark tint | Dark text shade |
| --- | --- | --- | --- | --- |
| Sea Green | `#DAF9F1` | `#037658` | `#024B38` | `#5DE4C1` |
| Marigold | `#FFF6E3` | `#8C6A26` | `#594418` | `#FFD786` |
| Coral | `#FEEEE9` | `#A15B46` | `#563125` | `#FAB49F` |
| Cerulean | `#DBEDF3` | `#0E6E8E` | `#06303E` | `#64B3CD` |
| Raspberry | `#FDE3E9` | `#B33553` | `#541927` | `#F587A1` |
| Won | `#E1E8EA` | `#073B4C` | `#073B4C` | `#CDD8DB` |
| Lost grey | `#E6EBED` | `#456C79` | `#2B3234` | `#8FA7AE` |

The delete button is `#B33553` with white text in both modes, because white on the bright Raspberry falls below 4.5.

### Contrast

- Each text shade has a contrast of at least 4.5 on the panels, on the page and on its own tint, in both modes.
- In dark mode, so does all other text, including labels and small counts on solid colors. The only exceptions are a ticked follow-up as it fades away, the faint copy a picked-up card leaves in its place, and a button while it can't be used.

### Stage and status colors

| Stage | Color |
| --- | --- |
| New | Sea Green |
| Qualified | Marigold |
| Proposal | Coral |
| Negotiation | Cerulean |
| Won | Midnight, or Sea Mist in dark mode |
| Lost | Lost grey |

The open stages follow the brand's order. Won has its own color rather than Sea Green, so no two stages share one.

Text on a solid stage color:

- **Light mode:** white on Negotiation and Won, and Midnight on the rest.
- **Dark mode:** black on Negotiation, and Midnight on the rest.

| Contact status | Color |
| --- | --- |
| Lead | Coral |
| Qualified | Marigold |
| Customer | Sea Green |

### Shapes and details

- **Panels:** 20px corners, with no outline and at most a very soft shadow. There are no colored stripes on one edge and no line across the top of the page.
- **Cards:** 12px corners. A picked-up card has a Cerulean outline and a deeper shadow.
- **Dialogs and messages:** they float above the page with a deeper shadow. Dialogs have 20px corners and messages have 12px. A shadow doesn't show in dark mode, so the page behind a dialog is covered with see-through Midnight, at 60%, which sets the black dialog apart from the black panels.
- **Buttons and fields:** 8px corners.
- **The dark mode switch:** Lost grey when it's off and Sea Green when it's on, with a knob in the panel color.
- **Tags and chips:** fully rounded. The probability on a card is a smaller square tag.
- **Late deals:** marked with a Raspberry "Late" tag, not a stripe or a colored border.
- **Gradients:** only the soft fill under the revenue line.
- **Tables:** 44px rows with a faint tint on hover. Figures are right-aligned.
- **Focus:** keyboard focus always shows a Cerulean ring.

### Words

Plain business English, short labels and no exclamation marks.

- Buttons say what they do: "Add deal", "Save", "Cancel", "Delete", "Log activity".
- Money is in whole US dollars and always shows its currency, like `$12,500`. Where space is tight, large amounts are shortened, like `$85K` or `$1.2M`: the charts, the funnel, the dashboard's revenue won and stage legend, and the Won and Lost columns and cards.
- Dates read like "Mar 14, 2026", or "Mar 14" on cards and the dashboard's follow-ups. Recent times read like "3 days ago".

## How it's built

### Parts

- `backend/`: the FastAPI app. It serves JSON under `/api`, keeps the data and holds the business rules and the dashboard figures.
- `frontend/`: the React app, built with Vite and TypeScript. The Vite dev server passes `/api` requests to the backend.
- `e2e/`: the Playwright tests.
- `data/`: the SQLite database file, which git ignores.

### Backend

Each feature (`organizations`, `contacts`, `deals`, `activities` and `dashboard`) has its own folder with the same few files:

| File | Its one job | It never |
| --- | --- | --- |
| `api.py` | The routes and their request models. Reads the clock and passes the date in | Writes SQL |
| `queries.py` | Reads and writes the database with SQLAlchemy Core. Takes and returns plain values | Imports FastAPI or reads the clock |
| `rules.py` | Decisions in plain Python, only where there's real logic: deals and the dashboard | Touches the database |

- To read another feature's data, a feature uses the shared tables in `tables.py` or calls that feature's `queries.py`. To write it, it always calls that feature's `queries.py`.
- No feature imports another feature's `api.py`. Only `main.py` does.
- `deals` uses `contacts` and `activities`, and neither of them imports `deals`, so there are no import loops.
- A new area is a new folder with the same files and one line in `main.py`.
- Each request is one database transaction, saved before the reply is sent.
- `clock.py` is the only place the backend reads the date and time, so tests can choose them.

### Database

- One SQLite file. The whole schema is in `backend/tables.py`, and missing tables are created when the app starts. There are no migrations.
- SQLite only enforces links between tables when it's told to on each connection, so the backend turns that on every time it connects. The rule that stops an organization with deals from being deleted is also checked in code first, so it returns a plain message.
- Times are stored in the computer's local time, with no time zone. Dates are stored as `YYYY-MM-DD`.

### API

All requests and replies are JSON. A `PATCH` changes only the fields it's sent. Problems come back with a plain `detail` message:

- 404 when a record, or one it's being linked to, doesn't exist.
- 409 when something isn't allowed: deleting an organization that has deals, or changing or deleting a stage entry.
- 422 when a field is missing or wrong.

| Request | What it does |
| --- | --- |
| `GET /api/organizations` | All organizations, each with its number of contacts, number of open deals and open value |
| `POST /api/organizations` | Adds one |
| `GET /api/organizations/{id}` | One, with its contacts, its deals and the counts its delete dialog needs |
| `PATCH /api/organizations/{id}` | Changes it |
| `DELETE /api/organizations/{id}` | Deletes it, unless it has deals |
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
| `POST /api/deals/{id}/move` | Moves it to a stage and a place in that column, counting from 0: `{"stage": "proposal", "index": 2}` |
| `DELETE /api/deals/{id}` | Deletes it and its activities |
| `GET /api/deals/{id}/timeline` | Its timeline |
| `POST /api/activities` | Logs an activity on one contact or one deal |
| `PATCH /api/activities/{id}` | Changes it, or marks its follow-up done or not done |
| `DELETE /api/activities/{id}` | Deletes it |
| `GET /api/dashboard` | Every dashboard figure, chart and list in one reply |

### Frontend

- **Pages:** React Router, with one route for each table, each record's page, the board and the dashboard.
- **Data:** TanStack Query. After any save, whether it worked or not, everything on screen is loaded again, so every screen agrees with what's saved.
- **Tables:** TanStack Table. Search and sort happen in the browser, since one salesperson's records fit easily.
- **Charts:** Recharts. The funnel is plain CSS.
- **The board:** dnd-kit (`@dnd-kit/core` and `@dnd-kit/sortable`). Its figures are worked out in the browser from the deals, so they change the moment a card moves. The dashboard's figures come from the backend.
- **Dialogs, messages and tooltips:** Radix UI.
- **Icons and dates:** lucide-react and date-fns.
- **Forms:** plain React state, with no form library.
- **Styles:** CSS modules, with no CSS framework. Colors, fonts, sizes, corners and spacing are CSS variables in `frontend/src/styles/theme.css`. That includes every color, even white text and overlays. Dark mode gives the color variables new values in that one file, and components have no dark mode styles of their own.
- **Dark mode:** the choice is kept in the browser's local storage and is applied before the page first shows. The backend knows nothing about it.

### Commands

The npm scripts in the root `package.json` work the same on Mac, Linux and Windows. Node, uv and Google Chrome need to be installed first. `docs/STATUS.md` has the steps.

- `npm install`, once: installs everything the frontend and tests need. uv sets up Python by itself on first use.
- `npm run dev`: starts the backend on port 8000 and the frontend on port 5173, then opens the dashboard in the browser once the backend is ready. The backend only listens on this computer (127.0.0.1), so no one else on the network can reach it.
- `npm run seed`: empties the database and fills it with fresh sample data. It works while the app is running.
- `npm test`: runs the backend tests, then the frontend type check and tests, then the browser tests. It stops at the first that fails.

Two settings change the defaults: `ACCOUNTABLE_DB` is the database file (`data/accountable.db`), and `ACCOUNTABLE_API_PORT` is the backend port the frontend talks to (8000).

### Tests

- **pytest**, in `backend/tests/`: the stage rules, deletes, timelines, follow-ups, every dashboard figure, start-up and the sample data. Each test has its own database and a chosen date.
- **Vitest**, beside the code it tests: formats, the board's figures, the late check, the delete messages, and the main forms and components.
- **Playwright**, in `e2e/`: what a salesperson does in each section, in the installed Google Chrome. Any error in the browser's console fails the test. One test checks that no screen requests anything from outside the computer. Another turns on dark mode, reloads the page and checks that it's still on. The contrast tests turn on dark mode and measure all the text on every screen, and in the dialogs, messages and tooltips.

The browser tests start the app themselves, with their own ports and database, so they never touch real data and can run while the app is open.

## Sample data

A database with no records is filled with sample data when the app starts, so every screen looks alive the first time. The data comes from handwritten lists in `backend/samples.py`, with made-up names. All its dates are worked out from the day it's loaded, and loading it twice on the same day gives the same data.

In it, our business sells business software (subscriptions and setup work) to other companies:

- **15 organizations** across ten industries, such as logistics, healthcare, retail and education. Each has a website and a line of notes.
- **40 contacts:** 15 leads, 10 qualified and 15 customers. Four have no organization. Every main contact on a won deal is a customer.
- **33 deals,** worth $6,000 to $140,000 each:
  - 13 open across the four open stages, 3 of them late. Two have a probability set by hand.
  - 14 won and 6 lost, spread over the last 12 months.
- **127 activities:** 55 notes, calls and emails, and 72 stage entries that match each deal's path to its stage. Five follow-ups are due in the next 7 days, four are overdue and three are done.
