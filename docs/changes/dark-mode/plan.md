# Plan: dark mode

This plan builds what `intent.md` in this folder asks for and `docs/spec.md` describes. The spec wins if the two ever disagree.

The brand rules are in the brand skill, `.claude/skills/brand/SKILL.md`. Load it before any UI work. Where the spec differs from it, the spec already made that choice, so follow the spec:

- Negotiation's label is black in dark mode, not white, to reach 4.5.
- The delete button is a darker Raspberry, also to reach 4.5.
- Won is Midnight or Sea Mist and Lost is grey, where the brand would add Raspberry fifth. Raspberry is kept for things that need attention.
- The pipeline header's main text is white, with Sea Mist for the rest.

The approach: first give every color variable one job, with light mode unchanged. Then give the variables dark values in `theme.css`. Then add the switch. Components never know which mode is on.

The mode is one attribute, `data-theme="dark"`, on the page's `<html>` element. Light mode has no attribute. The choice is kept in local storage under `theme`, as `dark` or `light`.

## Files that change

Paths are from the repo root. The backend doesn't change, and there are no new dependencies.

### Styles

| File | Change | Phase |
| --- | --- | --- |
| `frontend/src/styles/theme.css` | The new variables below, then a `:root[data-theme='dark']` block with `color-scheme: dark` and every dark value. The comment at the top is brought up to date | 1, 2 |
| `frontend/src/styles/global.css` | Body text and the icon button's hover use `--ink`. `.button.quiet` gets `--ink`, because today it inherits Midnight from `.button`. `.button.danger` uses `--danger` and `--white`. A `::placeholder` rule uses `--placeholder` | 1 |
| `frontend/index.html` | Links `theme.css` and `global.css` in the head. A one-line script before them sets `data-theme` from local storage | 1, 3 |
| `frontend/src/main.tsx` | No longer imports those two files | 1 |

Today some variables do several jobs. `--midnight` is the text color, the text on bright buttons, the pipeline header and the Won color, and dark mode needs those to differ. These are the variables to add:

| Variable | Used for | Light | Dark |
| --- | --- | --- | --- |
| `--ink` | Text, and Won's text shade | `#073B4C` | `#CDD8DB` |
| `--outline` | Field outlines, the ring on a hovered card or tile, the line chart's hover line | `#CDD8DB` | `#456C79` |
| `--inverse`, `--on-inverse` | Won, messages, tooltips, the chosen chip and activity type, the hint on a picked-up card | `#073B4C`, `#FFFFFF` | `#CDD8DB`, `#073B4C` |
| `--inverse-quiet`, `--inverse-hover` | The Dismiss icon on a message, and its hover background | `#CDD8DB`, white at 12% | `#073B4C`, Midnight at 12% |
| `--on-cerulean` | Text on Negotiation | `#FFFFFF` | `#000000` |
| `--won-tint` | Won's tint. Replaces `--midnight-tint` | `#E1E8EA` | `#073B4C` |
| `--track` | The empty part of a column's share bar | `#E1E8EA` | `#073B4C` |
| `--overlay` | What covers the page behind a dialog | `rgba(10, 38, 51, 0.32)` | `rgba(7, 59, 76, 0.6)` |
| `--placeholder` | The hint in an empty field, such as "Search" | `#757575`, Chrome's own | `#8FA7AE` |
| `--chip-count-opacity` | The count on a filter chip | 0.7 | 1 |
| `--step-count-opacity` | The count on a funnel bar | 0.85 | 1 |
| `--danger`, `--white` | The delete button, and white text on it and on the pipeline header | `#B33553`, `#FFFFFF` | The same |

Of the variables already there:

- **Get a dark value:** `--page`, `--panel`, `--muted`, `--lost-ink` and every tint and text shade, all from the spec's tables. Also `--line` (`#2B3234`) and `--hover` (`#021217`), which the spec doesn't give.
- **Stay the same:** the five bright colors, `--midnight`, `--mist`, `--lost` and `--tick-ring`. After this change `--midnight` is only the pipeline header and the text on bright colors, and `--mist` is only the header's secondary text.

### Components

| File | Change | Phase |
| --- | --- | --- |
| `frontend/src/lib/stages.ts` | Negotiation's label uses `--on-cerulean`. Won uses `--inverse`, `--won-tint`, `--ink` and `--on-inverse` | 1 |
| `frontend/src/components/Tag.tsx` | An upcoming follow-up's tag uses `--ink` | 1 |
| `ActivityForm`, `DataTable`, `Dialog`, `Messages` and `Timeline` `.module.css`, in `frontend/src/components/` | Use the new variables for text, the overlay, the message, the tooltip and the chosen type | 1 |
| `frontend/src/forms/Form.module.css` | Field outlines use `--outline` | 1 |
| `frontend/src/pages/Contacts.module.css` | The chips use `--ink`, `--inverse` and `--chip-count-opacity` | 1 |
| `frontend/src/pages/dashboard/dashboard.module.css`, `WonCharts.tsx` | The tile's hover ring, the chart tooltip, the funnel counts, the highest month's label and the hover line | 1 |
| `frontend/src/pages/pipeline/board.module.css` | The header's white text, the share bar, the card's hover ring and the hint | 1 |
| `frontend/src/lib/darkMode.ts` | New. `isDark()` reads the attribute. `setDark(on)` sets the attribute and saves the choice | 3 |
| `frontend/src/components/DarkModeSwitch.tsx`, `.module.css` | New. A `<button role="switch">` with a moon icon and the label "Dark mode", built like `Tick`. It starts from `isDark()` | 3 |
| `frontend/src/components/Layout.tsx`, `Layout.module.css` | The switch at the bottom of the sidebar, outside the navigation | 3 |

### Tests and docs

| File | Change | Phase |
| --- | --- | --- |
| `frontend/src/styles/theme.test.ts` | New. See Proof | 1, 2 |
| `frontend/src/components/DarkModeSwitch.test.tsx` | New. See Proof | 3 |
| `frontend/src/test/setup.ts` | Clears local storage and `data-theme` after each test | 3 |
| `e2e/dark-mode.spec.ts` | New. See Proof | 3 |
| `e2e/contrast.ts`, `e2e/contrast.spec.ts` | New. A helper that finds text below 4.5, and the test that uses it on every screen | 4 |
| `e2e/look.spec.ts` | Saves the dashboard and the pipeline in both modes | 4 |
| `docs/changes/dark-mode/*.png` | New. `dashboard-light`, `dashboard-dark`, `pipeline-light` and `pipeline-dark` | 4 |
| `docs/spec.md` | One sentence under Tests about the contrast test. The rest already describes dark mode | 4 |
| `docs/STATUS.md` | A dated line for this plan and for each phase | 1 to 4 |

## Order of work

The switch comes after the colors, so there's never a working switch with a half-finished dark mode behind it. In each phase, write the tests first and see them fail.

### Phase 1. One job per color, with light mode unchanged

1. Before changing anything, take light screenshots of all eight screens, and of a form, a delete dialog, a message, both tooltips, a chosen chip and a picked-up card. This is a one-off script outside the repo.
2. Write the test that finds colors outside `theme.css`. It fails on today's code.
3. Add the new variables with their light values only, and move every use to the right one.
4. Link the two stylesheets in `index.html` and take their imports out of `main.tsx`.
5. Take the screenshots again and compare them pixel by pixel.

**Done when:** the screenshots are identical, the test passes, and so does `npm run check`.

### Phase 2. The dark colors

1. Write the contrast tests in `theme.test.ts`.
2. Add the dark block to `theme.css`.
3. Set `data-theme` by hand in Chrome's developer tools and look at every screen.

**Done when:** `npm run check` passes, and every screen reads well in dark mode. Nobody using the app can turn it on yet.

### Phase 3. The switch

1. `darkMode.ts` and `DarkModeSwitch`, with their tests and the clean-up in `setup.ts`.
2. The switch in the sidebar.
3. The script in `index.html`.
4. `dark-mode.spec.ts`.

**Done when:** `npm run check` passes, and the choice is still there after a refresh and after restarting `npm run dev`.

### Phase 4. Every screen, and sign-off

1. The contrast helper and its test. Check the helper first: put the two count opacities back to 0.7 and 0.85 for one run, and see it report both counts.
2. Fix what it finds, in `theme.css` only.
3. Compare light mode with the screenshots from phase 1 again. Only the switch should differ.
4. `look.spec.ts` in both modes, then copy the four screenshots into this folder.
5. Do the checks by hand under Proof.
6. Finish `docs/spec.md` and `docs/STATUS.md`.

**Done when:** `npm run check` passes, the four screenshots are in this folder, and every check by hand is done.

## Risks

| Risk | What could go wrong | What this plan does |
| --- | --- | --- |
| A white flash on opening | `npm run dev` adds styles only once the app's code has loaded, so a script alone isn't enough. Tried in a scratch copy: with only the script, the page had no background until the app loaded. With the stylesheets linked, it was `#04232E` from the start | Links both stylesheets in `index.html`. A test holds the app's code back and checks the background |
| Light mode changes by accident | Moving about 40 uses to new variables is easy to get slightly wrong | Phase 1 changes nothing else and compares screenshots. The sample data depends on the date, so take both sets on the same day with fresh sample data. If the day has changed, take the first set again from commit 67f68dc |
| Text that fails 4.5 though its colors pass | Faded text is weaker than its color. Kept as they are, these would fail in dark mode: the count on a chosen chip (4.05), the count on the Proposal funnel bar (4.20) and the "Search" hint (3.55) | Each gets its own variable. The contrast test measures what's on screen, with fading included |
| Text that inherits the wrong color | The Cancel and Edit buttons take Midnight from `.button`, so they'd be Midnight on black. A search for color names doesn't show this | `.button.quiet` gets `--ink`, and the contrast test covers every button |
| Won and Midnight mixed up | Won flips to Sea Mist, but the pipeline header stays Midnight. Both are `--midnight` today | Separate variables. The pipeline screenshot shows both |
| Chrome's own parts | Date pickers, drop-down lists and scroll bars ignore the app's colors | `color-scheme: dark` switches them. Playwright can't photograph the pop-ups, so they're checked by hand |
| The storage name is written twice | The script in `index.html` runs before the app, so it can't share code with `darkMode.ts` | The reload test fails if the two don't match |

### Gaps in the spec, and what this plan does

1. **Lines and hover tint.** The spec gives no dark values. Lines use Lost grey's dark tint, as they use its light tint today. The hover tint is halfway between the page and the panel, as today.
2. **Behind a dialog.** The spec says see-through Midnight, but not how strong. It's 60%, to be checked by eye in phase 2.
3. **The switch's own look.** Off is Lost grey and on is Sea Green, with a knob in the panel color.
4. **Two tabs open at once.** The other tab changes when it's refreshed.

### Left alone in light mode

Some text is below 4.5 in light mode today: the white label on Negotiation (3.96) and its count in the funnel (3.30), the "Search" hint (4.16) and the count on the Proposal funnel bar (4.20). The intent says light mode stays exactly as it is, so they aren't fixed here.

### Kept out on purpose

- **A switch package.** Radix has one, but a button with `role="switch"` does the job, as `Tick` already does for tick boxes.
- **axe-core for contrast.** It's the mature tool for this, but the intent asks for a case before adding a package, and the case is weak. The documentation checked for this plan doesn't say that it covers chart labels or field hints, so a helper would be needed anyway. Every background here is a flat color, so one short helper covers everything.
- **Pixel-by-pixel screenshot tests in the repo.** The data changes with the date.
- **A React context for the mode.** Only the switch needs to know it.

## Proof

`npm run check` runs every test below. The number after each is the success criterion in `intent.md` it proves. "Rule" means it proves one of the intent's constraints.

### Unit tests: Vitest (in `frontend/src/`)

`styles/theme.test.ts`, which reads `theme.css`

- no color is written outside `theme.css`, in any style or component (rule)
- every text shade is at least 4.5 on the panel, on the page and on its own tint, in both modes (rule)
- in dark mode, text, secondary text and field hints are at least 4.5 on the panel, the page and the hover tint (rule)
- in dark mode, the label on each solid color is at least 4.5: the six stages, the main button, the delete button, messages and the pipeline header (rule)

`components/DarkModeSwitch.test.tsx`

- starts off, with the page in light mode (rule)
- turning it on makes the page dark and saves the choice, and turning it off does the reverse (2)
- starts on when the page opened in dark mode (2)

The existing tests stay as they are and still pass (1). No backend tests change.

### End-to-end tests: Playwright (in `e2e/`)

`dark-mode.spec.ts`

- the switch turns dark mode on, it stays on in all five sections and after a reload, and turning it off is remembered too (2)
- starts in light mode even when the computer prefers dark (rule)
- opens in dark mode with no flash: with the app's code held back, the background is already dark and `color-scheme` is dark (rule)
- text typed in "Log activity" is still there after switching (spec)

`contrast.spec.ts`, all in dark mode (rule)

- all text is at least 4.5 on all eight screens, including chart labels, field hints and small counts
- the same with each of these showing: a form with an error, a delete dialog, a refused delete, a failed save's message, a timeline tooltip, a chart tooltip, a chosen filter chip, a search with no results, and a card picked up by keyboard
- it skips only the intent's three exceptions: a ticked follow-up fading away, a picked-up card's faint copy, and a disabled button

`look.spec.ts`

- saves screenshots of the dashboard and the pipeline in both modes to `test-results/look/` (3)

### By hand, before it's called done

In Google Chrome, with the console open, after `npm run seed`:

The agent did the ticked ones on 2026-12-28 and 2026-12-29, by driving Chrome and looking at the screenshots. The scroll bars are dark. Playwright can't photograph the pop-ups, so they're left for a person. On 2026-12-29 the date picker was dark, but the industry suggestions were white. That fix is left for later, under Ideas for later in `docs/STATUS.md`. The drop-down lists are still to check.

- [x] Every screen in dark mode, checked by eye against the brand and the spec's colors
- [ ] The date picker, the drop-down lists, the industry suggestions and the scroll bars are dark
- [x] A dialog stands out from the panels behind it
- [x] Refresh each section in dark mode, and see no flash
- [x] Drag a card by mouse in dark mode, and see its Cerulean outline
- [x] Reach the switch with Tab, see its focus ring, and turn it on and off with Space
- [x] Stop and restart `npm run dev`, and see dark mode still on
- [x] The switch and the sidebar at 1280 and 1024 wide, and in a short window
- [x] No errors in the console at any point
