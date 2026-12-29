# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught. Deploy starts in a fresh session, so look at the earlier sessions for this change too.
2. Compare it with the list under Seen once. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead. Make the mistake happen, then show that the tool stops it.
3. Update Seen once: add each new mistake in one line, and take off any that step 2 dealt with.
4. Remove anything out of date.
5. Improve this file, so that the next round makes a better change. Keep this as the last step.

## Seen once

- 2026-12-07, mvp: a test listed under Proof in the plan was left out, and nobody said so until the review.
- 2026-12-28, harness: the sidebar test in `App.test.tsx` hit Vitest's 5 second limit once, during a check at the end of a turn.
- 2026-12-28, dark-mode: a new test passed without checking what it claimed to. On four screens the contrast test only proved that it had measured the sidebar.
