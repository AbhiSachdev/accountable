# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

## Constraints

- Light mode stays the default, and the app remembers the choice.
- Light mode looks exactly as it does today, apart from the toggle and a card dragged by mouse, which now shows the Cerulean outline spec.md asks for. The outline was agreed on 2026-12-29, after the build.
- Colors stay in one place, as tokens, with no scattered overrides.
- All text in dark mode has a contrast of at least 4.5, the rule in spec.md, including labels on solid colors. White on Negotiation's Cerulean falls below that, so its label changes in dark mode only. The only exceptions are a ticked follow-up as it fades away, the faint copy a picked-up card leaves in its place, and a button while it can't be used.
- Won is Sea Mist with Midnight text in dark mode, because Midnight almost disappears on the brand's dark surfaces.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
