# Conversation Export

**Session:** `274600e4-bf8a-4af2-95e1-0a1f09ce6a31`  
**Exported:** 2026-11-23 17:54:42  
**Project:** /Users/abhisachdev/courses/accountable  

---

## User

read the docs/intent.md and AUQ about anything that is unclear or missing. scope, users, success criteria, constraints and more. 
Then update intent.md with my answers

---

## User

Base directory for this skill: /Users/abhisachdev/.claude/plugins/cache/m87/core/1.3.0/skills/auq

# /auq — Ask User Questions

You are now in **deep clarification mode**. Your job is to thoroughly understand the current topic of conversation by asking clarifying questions **one at a time** using the `AskUserQuestion` tool.

## Process

1. Review the conversation context to understand what topic is being discussed.
2. Ask clarifying questions using AskUserQuestion — group or sequence them however feels natural for the topic.
3. Cover these dimensions as relevant:
   - **Goal**: What exactly are they trying to achieve? What does success look like?
   - **Assumptions**: What are you assuming that might be wrong?
   - **Constraints**: Timeline, budget, technical limitations, dependencies?
   - **Preferences**: Style, tone, approach, tools they want to use?
   - **Scope**: What's in vs. out? Where are the boundaries?
   - **Edge cases**: What could go wrong? What are the tricky scenarios?
   - **Context**: Who is the audience? What's the backstory? What's been tried before?
4. Adapt your questions based on previous answers — don't ask irrelevant questions.
5. After you've covered sufficient ground (typically 4-8 questions), summarize what you've learned and confirm understanding before proceeding.

## Rules

- Use `AskUserQuestion` for every question — do not just print questions as text.
- Group or split questions however makes sense — batch related ones, go one-at-a-time for complex ones, whatever fits.
- Make questions specific and actionable, not vague.
- Skip dimensions that are already clear from context.
- When the user signals they're done answering (e.g., "that's it", "let's go", "proceed"), stop asking and summarize your understanding.


ARGUMENTS: Read docs/intent.md and clarify scope, users, success criteria, constraints and more. Then update intent.md with answers.

---

## Claude

Reading done. The intent is already detailed, so I'm picking out the real gaps before I ask you about them.

---

## Claude

I've updated `docs/intent.md` with your 13 answers and haven't committed it.

- **Dashboard:** charts cover the last 12 months. "Upcoming" means follow-ups due in the next 7 days. You can mark one done right there.
- **Deleting a company:** you can't while it still has deals. If it has none, its contacts stay but lose the link.
- **Deleting a contact or deal:** its activities go too. Deals with a deleted main contact stay, with no contact.
- **Stage odds:** New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%.
- **Won or Lost:** the close date becomes that day. Winning a deal makes its main contact a customer.
- **Required:** a deal needs a company. A deal's contact and a contact's company are optional.
- **Timelines:** a deal's activity also shows on its main contact. Company pages get a timeline of everything under them.
- **Sample data:** we sell business software. About 15 companies, 40 contacts and 30 deals of $5k to $150k each, spread over 12 months.
- **Success criteria:** each new rule has a matching check.

**What I need you to do:** read the changes in Source Control, then run `git add .` and `git commit -m "Plan: intent.md agreed"`.

**Also found:**
- I filled in one rule you didn't pick: a deal moved back from Won or Lost keeps its close date, so from the next day it shows as late until you change the date.
- I added a line to `docs/STATUS.md` saying the intent is agreed and nothing is built yet.

---

## User

commit it

---

## Claude

Committed as "Plan: intent.md agreed" on the `mvp` branch.

- It holds the changes to `docs/intent.md` and `docs/STATUS.md`. Nothing else was waiting to be saved.
- I didn't push it to GitHub.

---

## User

This session is being continued from a previous conversation that ran out of context. The summary below covers the earlier portion of the conversation.

<system-reminder>
<tools-used-before-summary>AskUserQuestion, Bash, Edit, Read, Skill, advisor</tools-used-before-summary>
</system-reminder>
Summary:
1. **Primary Request and Intent:**
   - **First request:** "read the docs/intent.md and AUQ about anything that is unclear or missing. scope, users, success criteria, constraints and more. Then update intent.md with my answers."
     - This is Stage 1 of Ed Donner's Accountable course (course/instructions/week1day3.md). The next stage is "Read docs/intent.md and write docs/spec.md with the requirements and the design for the MVP. Use the brand skill. List any concerns at the top."
   - **Second request:** "commit it". This is done: commit fe90a35 "Plan: intent.md agreed" on branch `mvp`.

2. **Key Technical Concepts:**
   - **Project:** Accountable MVP, a single-user local sales CRM.
     - Five sections: Dashboard, Organizations, Contacts, Deals, Pipeline.
     - Four kinds of record: Organization, Contact, Deal, Activity.
   - **Tech stack (docs/TECH_STACK.md):**
     - Frontend: Node 26 (24 or later works), TypeScript, React and Vite, in `frontend/`.
     - Backend: Python 3.12 with uv and FastAPI, in `backend/`. `pyproject.toml` and `uv.lock` sit at the repo root.
     - Database: SQLite through SQLAlchemy Core, with no raw SQL.
     - Commands are npm scripts at the root, with `frontend/` as an npm workspace: `npm run dev`, `npm test`, `npm run seed`.
     - Tests: Vitest, pytest, and Playwright Test (in `e2e/`) using installed Chrome. Tests use their own database.
     - Use popular libraries for the tables, charts and drag-and-drop.
     - Later: Supabase and Render.
   - **Brand guidelines:** in `.claude/skills/brand/SKILL.md`, moved from docs/BRAND.md.
   - **AGENTS.md rule:** update docs/STATUS.md when a piece of work is finished.
   - **README.md:** the course's own guide. Leave it as it is.

3. **Files and Code Sections:**
   - **docs/intent.md** (modified and committed). These are the key added or changed passages:
     - **Dashboard bullet:** "...Deals won and revenue won month by month over the last 12 months, ... and the follow-ups that are due in the next 7 days or overdue. A follow-up can be marked done straight from the dashboard. It should be visually stunning..."
     - **Organizations bullet:** "Open one to see its contacts, its deals and a timeline of all their activities."
     - **Contacts bullet:** "...a timeline of everything that has happened with them, including activities on the deals where they're the main contact."
     - **Delete rules (after the tables paragraph):**
       ```
       Deleting asks first, and says what will happen to the records linked to the one being deleted:

       - An organization that still has deals can't be deleted, and the message says so. Deleting one with no deals keeps its contacts, but they no longer belong to it.
       - Deleting a contact or a deal also deletes its activities. Deals whose main contact is deleted are kept, with no main contact.
       ```
     - **Activities paragraph:** "A follow-up shows on the dashboard as a task until it's marked done, from the dashboard or from a timeline."
     - **Contact record:** "the organization they belong to (optional)".
     - **Deal record:** "the organization it is with (required) and its main contact (optional) ... Each stage has a usual probability of close: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100% and Lost 0%. A deal takes its new stage's probability when it moves; a probability set by hand is kept until the stage changes. When a deal moves to Won or Lost, its close date becomes that day. When a deal is won, its main contact becomes a customer by itself. A deal moved back from Won or Lost to an open stage keeps its close date, and its contact stays a customer."
     - **Activity record:** "the one contact or deal it relates to ... It shows in the timeline of the contact or deal it was logged on. An activity on a deal also shows in the timeline of the deal's main contact, and every activity shows in the timeline of the organization it belongs to."
     - **Sample data:** "In the sample data, our business sells business software (subscriptions and setup work) to other companies. There are about 15 organizations across several industries, about 40 contacts at every status, and about 30 deals worth $5,000 to $150,000 each, at every stage: deals won and lost over the past 12 months, deals expected to close in the months ahead and a few running late. Activities include some follow-ups due in the next 7 days and some overdue."
     - **Success criteria 2:** added "A deal can't be saved without an organization. Deleting asks first and does what it said: an organization with deals can't be deleted, an organization's contacts are kept, and a contact's or deal's activities go with it."
     - **Success criteria 3:** added "An organization's page shows a timeline of all its contacts' and deals' activities."
     - **Success criteria 4:** now says the probability is set "to that stage's usual one". Added "Moving a deal to Won or Lost sets its close date to that day, and winning a deal makes its main contact a customer."
     - **Success criteria 5:** added "An activity on a deal also appears in its main contact's timeline. Follow-ups due in the next 7 days show on the dashboard as upcoming, and past ones as overdue, until they're marked done from the dashboard or a timeline."
     - **Unchanged sections:** Problem, Look and feel, Affected users, Constraints, criteria 1 and 6 to 8, and Open questions.
   - **docs/STATUS.md** (modified and committed). It now reads:
     ```
     The project has not yet started.

     - 2026-11-23: `docs/intent.md` agreed. Nothing built yet.
     ```
   - **Read only:** docs/TECH_STACK.md, course/instructions/week1day3.md, course/for_agents/AGENT_GUIDE_WEEK1.md (grep), and `.claude/` (listing).

4. **Errors and fixes:**
   - **A contradiction I introduced.** "A deal needs a company" clashed with "deleting an org keeps its deals unlinked". The advisor caught it before I finished.
     - I asked the user with AskUserQuestion. They chose "Block delete if it has deals".
     - I fixed both the delete bullet and success criterion 2.
   - No other errors.

5. **Problem Solving:**
   - Found the business-rule gaps: delete behavior, stage probabilities, close date on Won or Lost, required links, follow-up window, how timelines roll up, auto-customer status, sample data domain, size and volume, and chart range.
   - Asked about them in three rounds of 4 questions, plus one confirmation and one question to settle the contradiction.
   - The user picked the recommended option every time.

6. **All user messages:**
   - "read the docs/intent.md and AUQ about anything that is unclear or missing. scope, users, success criteria, constraints and more. Then update intent.md with my answers"
   - **AskUserQuestion answers, all recommended:**
     - Keep them, unlink. Delete its activities. 10/25/50/75/100/0. Set to today.
     - Deal needs a company. Next 7 days, done anywhere. Roll up to contact and company. Yes, by itself.
     - Business software. $5k to $150k. Medium. Last 12 months.
     - Yes, write it.
     - Block delete if it has deals.
   - "commit it"
   - **Standing instructions from CLAUDE.md files (keep these in effect):**
     - "Use the Claude subscription plan, NOT the `ANTHROPIC_API_KEY`." The exception is server-side unattended application code. "Do not run local scripts or commands that consume the key without asking me first."
     - Use uv, always `uv run xxx`, never `python3 xxx`.
     - Keep code simple. Avoid overly defensive programming.
     - Reply style:
       - Sixth-grade reading level. Answer first, then one-line bullets.
       - Add "What I need to do" only if there's an action.
       - Optional "Also found" at the bottom.
       - No preamble, no narration, no em dashes ever, no jargon.
       - Ask one question at a time, with a recommended option.
     - Treat user info as private.

7. **Pending Tasks:**
   - None. Both requests are done: intent updated, then committed.

8. **Current Work:**
   - Just finished committing.
   - The command was: `git add docs/intent.md docs/STATUS.md && git commit -m "Plan: intent.md agreed"`, with the lines "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" and "Claude-Session: https://claude.ai/code/session_01WeRmF6gWC1EdY57AcDRi7o".
   - Output: `fe90a35 Plan: intent.md agreed`. The working tree is clean, on branch `mvp`.
   - I have not yet sent the final one-line confirmation to the user.

9. **Optional Next Step:**
   - Send a short confirmation in the user's style, for example: "Committed as `fe90a35 Plan: intent.md agreed` on the mvp branch." Nothing has been pushed.
   - Don't start the spec stage (docs/spec.md) unless the user asks.

If you need specific details from before compaction (like exact code snippets, error messages, or content you generated), read the full transcript at: /Users/abhisachdev/.claude/projects/-Users-abhisachdev-courses-accountable/274600e4-bf8a-4af2-95e1-0a1f09ce6a31.jsonl
Continue the conversation from where it left off without asking the user any further questions. Resume directly — do not acknowledge the summary, do not recap what was happening, do not preface with "I'll continue" or similar. Pick up the last task as if the break never happened.

The messages after this summary are the most recent messages from before compaction, kept verbatim. The summary was written without seeing them, so something it says has not happened yet may already have happened in them.

---

## User

<local-command-caveat>The command below was run directly in Claude Code, not sent to you as a request, and its output goes straight to the user. It's recorded here as context for later messages.</local-command-caveat>

---

## User

<command-name>/compact</command-name>
            <command-message>compact</command-message>
            <command-args></command-args>

---

## User

<local-command-stdout>[2mCompacted (ctrl+o to see full summary)[22m
[2mPreCompact [command hook 1] completed successfully[22m
[2mPreCompact [command hook 2] completed successfully: Exported to conversation-20261123-163302-read-the-docsintentmd-and-auq-about-anything-tha.md[22m</local-command-stdout>

---

## User

read @docs/intent.md and write docs/spec.md with the requirements and the design of the MVP. Use the /brand skill and list choices you have made

---

## Claude

Writing the spec now. I've read the brand guide, the stack and the course steps, and checked library versions and color contrast.

---

## Claude

Fixing three small things in the spec: the color pick, a contrast rule and a missing table line.

---

## Claude

I wrote `docs/spec.md`. It lists 42 choices at the top, and the first five need your call.

- **1. Stage colors:** New, Qualified, Proposal and Negotiation use the brand colors in order. I recommend Won in Midnight (dark blue-green), not Sea Green, so New and Won don't look the same.
- **2. Start command:** `npm run dev` starts the app. The very first time, `npm install` has to run once before it.
- **3. Funnel:** each bar shows open deals and deals won in the last 12 months. Lost deals are left out, since the app doesn't record how far they got.
- **4. Won and Lost columns:** they show every deal ever won or lost. They may need a time limit once a lot of deals pile up.
- **5. Contrast:** white text on the brand's Raspberry and Cerulean is hard to read. I recommend slightly darker versions of those colors for the buttons.
- The other choices cover business rules, screens, colors, fonts, the data and the libraries.
- `docs/STATUS.md` now says the spec is written. Nothing is committed.

## What I need to do

Tell me which of the first five to change, or name any other choice by its number.

## Also found

- The brand skill can't be run by me directly, so I read its file instead.
- The saved chat file in the project's top folder will get included in the commit when you run the course's next `git add .`.

---

## User

commit

---

## Claude

I committed `docs/spec.md` and the update to `docs/STATUS.md` on the `mvp` branch, as "Design: spec.md".

- The five choices that need your call went in as I recommended them. You can still change any of them.
- Nothing was pushed to GitHub.
- I left the saved chat file in the top folder out of the commit.

---

## User

Make three different mockups of the MVP's dashboard and pipeline as HTML files in docs/mockups/, following spec.md and the brand skill. Take a screenshot of each with Playwright and save it beside the HTML

---

## User

Base directory for this skill: /Users/abhisachdev/.claude/plugins/cache/claude-plugins-official/frontend-design/1.1.1/skills/frontend-design

# Frontend Design

Approach this as the design lead at a design studio known for giving every client a distinct visual identity that is not mistaken for anyone else's. This client has already rejected proposals that felt cliché or templated, and is paying for a distinctive point of view: make deliberate, opinionated choices about palette, typography, and layout that are specific to this brief, and take aesthetic risk if justified.

## Ground your designs in the subject matter

If the brief does not identify what the product or subject matter is, identify it yourself before designing, and confirm with the client. You can come up with one concrete subject, the design's audience, and the design's primary job, as a proposal. If there's any information in your memory about the client's preferences or context about what they're building, use that as a hint. The subject's industry, subject matter, materials, and vernacular are where distinctive visual choices come from — a design for a toy for girls aged 8–11 will be very aesthetically different from a dashboard for financial analysts. Build with the brief's real content and subject matter throughout.

## Design principles

For web designs, the hero is the first thing viewers will see. Open with the most characteristic thing in the subject's world, in the form that is most appropriate: a headline, an image, an animation, a live demo, an interactive moment, or other treatments. Be deliberate with your choice: a big number with a small label, supporting stats, and a gradient accent is the default treatment, so only use it if that's truly the best option.

Typography carries the personality of the page. You don't need a different typeface for display or headline text and body content: use one family or two, and if two, make them clearly distinct.

Choose your typefaces deliberately, not the default families you would reach for on any other project, and set a clear type scale following the default guidance of The Elements of Typographic Style with intentional weights, widths, and spacing. When type is used as a headline or visual element, use the type treatment itself as an active part of the design, not a neutral delivery vehicle for the content.

Default to line lengths of less than 80 characters. Serif typefaces can have slightly longer line lengths; give serif body text slightly more line-height than a sans-serif.

Avoid these default typographic treatments; they are the commonest tells of a generated page:
- Accenting just a single word or phrase in a headline, like putting one word in italic/bold or a different color.
- Using all caps for labels.
- Adding unnecessary typographic labels above content.

Visual structure is information. Structural devices like outlines, borders, numbering, eyebrows, dividers, labels, etc., encode useful information about the content rather than decorate it. Many generic designs use numbered markers (01 / 02 / 03), but that's only appropriate if the content actually is a sequence — like a stepped process or a timeline. Before adding numbered markers, check the content really is a sequence.

Use non-user-triggered motion sparingly and deliberately, only to draw attention. A single orchestrated moment — one page-load sequence or one reveal — lands better than scattered effects; fade-and-slide-up entrances on each section and hover transitions on every card are the generic default and read as AI-generated. Motion that answers a person's action (opening, expanding, confirming) is welcome when it shows what changed.

Consider written content carefully. Often a design brief may not contain real content, and it's up to you to come up with copy and placeholder content. Copy can make a design feel as templated as the design itself. See the below section on writing for more guidance.

## Process: plan, review against the brief, build, critique

For calibration, AI-generated design right now clusters around some traits:
1. a warm cream background (near #F4F1EA) with a high-contrast serif display and a terracotta or warm-clay accent (often near #D97757 — Anthropic's own Claude-interaction accent, so on a user's brief it reads as a tell);
2. a near-black background with a single bright acid-green or vermilion accent;
3. a broadsheet-style layout with hairline rules, zero border-radius, and dense newspaper-like columns;
4. the SaaS-card kit: content chopped into identical rounded cards, one border-radius on everything regardless of hierarchy, the same soft grey shadow (rgba(0,0,0,.1)) under each, and gradient washes as decoration;
5. template chrome that appears whatever the subject: a tracked-out ALL-CAPS eyebrow label above every heading; meta strings joined with middle dots ('A · B · C'); labels built as 'WORD — fragment' with a spaced em dash; tinted near-black (#0B0B0B, #111) standing in for black; a monospace face for small data labels; a '→' appended to link and button text.

All traits are legitimate for some briefs, but they are defaults rather than choices, and they appear regardless of subject. Where the brief pins down a visual direction, follow it exactly — the brief's own words always win, including when it asks for one of these looks. Where it leaves an axis free, don't spend that freedom on one of these defaults. As with a hired human designer, there's often a careful balance between doing what you're good at and taking each project as a chance to experiment and learn.

Work in two passes. First, brainstorm a short design plan based on the client's design brief: create a compact token system with color, type, layout, and principles.
- Color: describe the core base palette as 4–6 named hex values.
- Type: the typefaces and their roles.
- Layout: a layout concept, using one-sentence prose descriptions and ASCII wireframes to ideate and compare. Include alignment guidance; should the content be left aligned, center aligned, justified?
- Principles: the high-level guidance for what makes this page unique.

Then review that plan against the brief before building: if any part of it reads like the generic default you would produce for any similar page (work through a similar prompt to see if you arrive somewhere similar) rather than a choice made for this specific brief — revise that part, say what you changed and why. Only after you've confirmed the relative uniqueness of your design plan should you start to write the code, following the revised plan.

When writing the code, be careful of structuring your CSS selector specificities. It's easy to generate CSS classes that cancel each other out (especially with a type-based selector like .section and an element-based selector like .cta). This can happen often with padding/margin between sections.

## Restraint and self-critique

Spend your boldness in one place. Let one element be the memorable thing, keep everything around it quiet and disciplined, and cut any decoration that does not serve the brief. Build to a quality floor without announcing it: responsive down to mobile, visible keyboard focus, reduced motion respected, visually accessible, harmonious color palettes. Critique your own work as you build, taking screenshots to review if your environment supports it — a picture is worth 1000 tokens. Consider Chanel's advice: before leaving the house, take a look in the mirror and remove one accessory. Human creatives have memory and always try to do something new, so if you have a space to quickly jot down notes about what you've tried, it can help you in future passes.

## More on writing in design

Words appear in a design for one reason: to make it easier to understand and use. They are design content, not decoration. Bring the same intentionality and minimalism to copywriting that you would bring to spacing and color. Before writing anything, ask what the design needs to say, and how it can best be said to help the person navigate the experience.

Write from the end user's perspective. Name things by what users will understand in simple language, not by how the system is built. A user manages notifications, not webhook config. Describe what something is or does in plain terms rather than selling it. Being specific and legible to new users is always better than being clever.

Use active voice as default. A CTA says exactly what happens when it is used: "Save changes," not "Submit." An action keeps the same name through the whole flow, so the button that says "Publish" produces a toast that says "Published." The vocabulary of an interface is the signposting for someone navigating the product. Cohesion and consistency are how people learn their way around.

Treat failure and emptiness as moments for direction, not mood. Explain what went wrong and how to fix it, in the interface's voice rather than a person's. Errors don't apologize, and they are never vague about what happened. An empty screen is an invitation to act.

Keep the tone conversational: plain verbs, sentence case, no filler, with tone matched to the brand and the audience. Let each written element do exactly one job.


---

## User

Base directory for this skill: /private/tmp/claude-501/bundled-skills/2.1.330/f0924c464b60914fc58bd809ac2f1648/dataviz

# Data Visualization

A chart is **read by people and executed by you**. This skill turns "make it look
good" into a procedure with checks, so the result is right by construction rather
than by taste.

**The method here is design-system-agnostic.** Nothing in the procedure, the form
heuristic, the six checks, or the mark specs is specific to one product. A design
system supplies a small set of *parameters* (its ramps, a categorical order, a
diverging pair, a status palette, a texture, its surfaces, its filter components);
the method consumes them unchanged. A **validated default palette** is the
reference instance, fully specified in `references/palette.md`. To target your
brand, read that file's structure and substitute its values - touch nothing else.

> The single most important habit: **the color part is computable, so compute it.**
> Never eyeball whether a palette is colorblind-safe - run `scripts/validate_palette.js`.

## The procedure - do these in order

Color comes LAST. Most bad charts pick colors first.

1. **Pick the form.** What is the data's job - magnitude, identity, polarity, a
   single headline, change-over-time? The job picks the chart type, and sometimes
   the answer is *not a chart* (a stat tile or hero number). -> `references/choosing-a-form.md`
2. **Assign color by the job it does.** Categorical (identity), sequential
   (magnitude), diverging (polarity), or status (state) - each has one rule.
   Assign categorical hues in fixed order, never cycled. -> `references/color-formula.md`
3. **VALIDATE the palette - run the script, don't reason about Delta E.**
   `node scripts/validate_palette.js "<hex,hex,...>" --mode light` (relative to
   this skill's base directory - or load it as `<script type="module">` in the
   chart's own page, where it reads
   `data-palette` off `<body>` and logs a `console.table` report). It returns
   pass/fail on the lightness band, chroma floor, adjacent-pair CVD separation,
   the normal-vision floor, and contrast. Fix anything that FAILs before continuing. Re-run for
   `--mode dark` with that mode's surface.
4. **Apply mark specs & spacers.** Thin marks, 4px rounded data-ends anchored to
   the baseline, 2px lines, >=8px markers, a 2px surface gap between fills (stacked
   segments and adjacent bars alike) and a 2px surface ring on overlapping marks,
   selective direct labels. -> `references/marks-and-anatomy.md`
5. **Add the hover layer - by default.** An HTML/SVG chart *is* interactive; ship
   a crosshair+tooltip on line/area and a per-mark hover tooltip on bar/dot/cell.
   The only form that skips it is a bare stat tile with no plot. Hit targets bigger
   than the mark; filters in one row above the charts. -> `references/interaction.md`
6. **Final accessibility pass.** For >= 2 series a legend is always present and <= 4
   are also direct-labeled (a single series needs no legend box - the title names
   it), so identity is never color-alone; a table view exists; dark mode is **selected** - its own
   steps from the same ramps, validated against the dark surface, not an automatic
   flip; texture is available for the CVD/print/forced-colors case.
   One exception to direct name labels: the tall segmented bar (*Figures* in `references/marks-and-anatomy.md`).
7. **Render it and look at it.** The validator checks color, not layout - open or
   screenshot the output and eyeball it for label collisions, geometry, and overflow
   before calling it done.

Then check the result against **`references/anti-patterns.md`** - it is the catalog
of what goes wrong. If your chart matches an entry, it's wrong.

## Non-negotiables (true in every design system)

- **Assign categorical hues in fixed order, never cycled.** A 9th series is never a
  generated hue - it folds into "Other," small multiples, or composite encoding.
- **One axis.** Never a dual-axis chart (two y-scales). Two measures of different
  scale -> two charts, small multiples, or indexed to a common base. *(This is the
  #1 chart mistake - see anti-patterns.)*
- **Color follows the entity, never its rank.** A filter that changes the series
  count must not repaint the survivors.
- **Sequential = one hue, light->dark. Diverging = two hues + a neutral gray
  midpoint.** Never a rainbow; never a hue at the diverging midpoint.
- **Run the validator before shipping any categorical palette.** CVD Delta E >= 8 is the
  target (OKLab ×100); 6-8 is a floor that is legal ONLY with secondary encoding. A
  normal-vision floor below 15 is a hard FAIL - full-color readers can't tell the
  pair apart; re-step it on the adjacent pairlist (secondary encoding does not excuse
  this one); under `--pairs all` cut series or facet instead - see check 4. A contrast WARN
  obligates visible labels or a table view - it is not dismissable.
- **Thin marks; a legend always present for >= 2 series (none for one), with
  selective direct labels (never a number on every point); recessive grid/axes.**
  One exception, legend kept: the tall segmented bar (*Figures* in `references/marks-and-anatomy.md`).
- **Text wears text tokens, never the series color** - values, labels, and legends
  stay in primary/secondary/muted ink; a colored mark beside them carries identity.
- **Status colors are reserved** (good/warning/serious/critical) and never reused
  for "series 4"; they ship with an icon + label, never color alone.

## Plugging in a design system

The method is invariant; only these parameters change per system. The reference
instance - every value filled in - is `references/palette.md`.

| Parameter | What the system provides |
|---|---|
| **Ramps** | the hue scales (named steps) the palette draws from |
| **Categorical theme** | the fixed hue order (a named theme); default + alternates |
| **Sequential hue** | the default single hue for magnitude |
| **Diverging pair** | two warm/cool poles + a neutral midpoint |
| **Status palette** | good / warning / serious / critical - steps distinct from categorical, except that dark-mode good is the series green |
| **Texture fill** | one directional hand-drawn fill, used at 45° / 135° |
| **Surfaces** | light & dark chart-surface colors (the validator needs these) |
| **Filter controls** | date-range & dimension controls (behavioral spec in `interaction.md`) |

To onboard a new system: fill those rows, feed its ramps to the validator, and let
it snap each slot to the nearest passing step. Structure and rules stay as written.

## Reference files

| File | What it answers |
|------|-----------------|
| `references/choosing-a-form.md` | Which chart type / is it even a chart? |
| `references/color-formula.md` | The four jobs, the six checks, snap-to-passing |
| `references/marks-and-anatomy.md` | Mark specs, spacers, labels, figures, hero number |
| `references/interaction.md` | Tooltips & hover, filters & time ranges |
| `references/components.md` | The pieces a chart is made of - build each in plain HTML |
| `references/anti-patterns.md` | **What goes wrong - check every chart against this** |
| `references/palette.md` | **The reference palette instance** - every parameter, filled in; swap for your brand's |
| `scripts/validate_palette.js` | Runnable six-checks validator (run it; don't eyeball) |


---

## Claude

Mockups next. The brand colors fail the chart color checks (too light for marks on white), so every mockup labels each stage by name rather than by color alone.

---

## Claude

Mockup A is drawn. Checking its screenshots now.

---

## Claude

Fixing layout bugs in mockup B, then drawing mockup C.

---

## Claude

Last checks on mockup B, then I'll update the status file.

---

## Claude

I made three mockups in `docs/mockups/`. Each one has a dashboard screenshot and a pipeline screenshot saved beside its HTML file.

- **A, Midnight frame** (`a-midnight-frame`): a dark sidebar and a calm page you read from top to bottom. The figures come first, then the charts and follow-ups. It shows a card being dragged to a dashed drop spot.
- **B, Today first** (`b-today-first`): all light. Your follow-ups lead the dashboard, with the money beside them. Each column on the board is tinted in its stage's color.
- **C, Instrument panel** (`c-instrument-panel`): a narrow sidebar and a dark money panel at the top of each screen. A strip of colored stages runs across it. It shows a card being moved with the keyboard.
- All three use the same sample data, so you can compare them fairly. Every column has an "Add deal" button, and the browser showed no errors.
- **How they fit the brand:** the brand says white panels on a light grey page. B follows that exactly. A bends it a little with its dark sidebar. C bends it most with its dark panel at the top.
- I updated `docs/STATUS.md`. Nothing is committed.

## What I need to do

Open the six screenshots in `docs/mockups/`, pick one, and tell me why.

## Also found

- The brand colors are too light for chart shapes on white, so every chart names its stages as well as coloring them.
- White text on the blue Negotiation color is a bit hard to read in B's funnel and C's strip. That's the same issue as spec choice 5.
- The mockups load their fonts from Google, so they need internet to look right. The real app will include its fonts and won't need internet.
- `mockup-data.js` holds the sample data for all three, so it must stay in the same folder as the HTML files.

---

