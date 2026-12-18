# PROMPTS.md: Prompt Traceability Log

| | |
|---|---|
| **Ticket** | ENG-18641, Static HTML Shell for Artisan Bakery |
| **Epic** | Core Infrastructure Overhaul |
| **Owner** | Ritika Saini (PDIT-INT-1255) |
| **AI assistant** | Antigravity |
| **Stack** | Semantic HTML5, vanilla CSS, minimal vanilla JavaScript, Vitest + jsdom (tests only), ESLint |

## 1. Approach

I acted as the product manager for the AI and kept each prompt small, with a single goal. The sequence follows the ticket's workflow:

1. Plan and agree on scope before any code is written.
2. Write the test suite from the acceptance criteria and confirm it fails.
3. Implement in small layers (logic, markup, styles, wiring) until the tests pass.
4. When something broke, paste the error back and revert instead of hand-editing.
5. Lint, audit accessibility, then document.

## 2. Prompt sequence

### Prompt 1: Plan first (no code)

**Goal:** Agree on architecture and map the requirements to testable criteria before writing anything.

```text
I'm building ticket ENG-18641: a "Static HTML Shell" order desk for Artisan Bakery
floor staff who currently use paper and Excel. Constraints: semantic HTML5 and
vanilla CSS only (no React, Tailwind or Bootstrap), monochrome design system,
16px/32px spacing steps, responsive.

Do NOT write code yet. Please:
1. Propose a minimal file structure.
2. Turn these requirements into a numbered list of testable acceptance criteria:
   empty state ("No data found"), loading indicator for slow 3G, invalid-form
   handling with red highlighted fields, 100% Lighthouse accessibility, a console
   analytics ping "[Analytics] User interacted with Static HTML Shell" after a
   primary action, and XSS sanitization before data is stored.
3. List anything in the spec that is ambiguous or contradictory and ask me before
   deciding.
```

**Outcome:** File structure and a list of acceptance criteria. The AI flagged that the analytics log, sanitization and loading indicator need a small amount of JavaScript even though the stack is "HTML/CSS". I accepted this and kept the JavaScript minimal.

---

### Prompt 2: Test suite first (TDD, red phase)

**Goal:** Encode the acceptance criteria as tests before any implementation exists.

```text
Using the approved acceptance criteria, set up Vitest with jsdom and write
tests/app.test.js. Do not write any implementation yet.

Cover:
- sanitizeText: strips <script> tags, inline event handlers, quotes, backticks
- validateOrder: empty name, quantity 0 / 51 / "abc" / 2.5, missing time, unknown
  item, notes over 200 characters, plus one valid order; errors returned per field
- filterOrders: match, case-insensitive match, no match returns []
- DOM: loading indicator visible during fetch and hidden afterwards
- DOM: "No data found" when a search has no results
- DOM: failed fetch shows an error with a Retry button, and Retry recovers
- DOM: invalid submit is blocked, sets aria-invalid, shows error text, focuses the
  first invalid field
- DOM: valid submit adds exactly one order and calls console.log with the exact
  analytics message (spy on console.log)
- DOM: user text is rendered as text, never as markup
- Accessibility basics: every control has a label, exactly one h1, a main
  landmark, html lang set
```

**Outcome:** One test file with 21 tests. Nothing is implemented yet.

---

### Prompt 3: Confirm the tests fail for the right reason

```text
Run the test suite. I expect every test to fail because the modules don't exist
yet. Show me the failures and confirm they fail for the expected reason (missing
modules), not because of a typo in the tests.
```

**Outcome:** Red phase confirmed. Failures were all "cannot resolve module".

---

### Prompt 4: Pure logic layer

```text
Now implement only the pure logic so the unit tests pass:
- js/utils.js: sanitizeText, validateOrder (returns { valid, errors, values } with
  per-field messages and a numeric quantity), filterOrders, logAnalytics
- js/data.js: five seed orders and fakeFetchOrders(delay) that resolves after the
  delay, with a way to force N failures for testing

Keep functions pure and small. No DOM code in these files. Run the tests and tell
me which now pass.
```

**Outcome:** All `sanitizeText`, `validateOrder` and `filterOrders` tests pass. DOM tests are still red.

---

### Prompt 5: Semantic HTML structure

```text
Write index.html using semantic HTML5 only:
- skip link, header with a single h1 and a labelled nav, main, footer
- Section 1 "Today's orders": labelled search input, a role="status" aria-live
  region for loading / empty / error messages, and an empty <ul> for orders
- Section 2 "Add an order": a form with novalidate and these fields, each with a
  visible <label for>: customer name, item (select with a "Choose an item"
  placeholder), quantity (number 1-50), pickup time, notes
- Each field needs aria-required where required and an aria-describedby pointing
  to a hidden error <p>
- Submit button with an aria-label that contains its visible text
- A confirmation <p> with role="status" and tabindex="-1" so focus can move to it

No inline styles, no inline scripts.
```

**Outcome:** A complete page skeleton with correct landmarks and form semantics.

---

### Prompt 6: Design system and responsive layout

```text
Write css/styles.css:
- Define ALL colors once as custom properties in :root: a grayscale scale from
  black to white, plus a single --color-error. No hex values anywhere else.
- Spacing tokens only at 16px and 32px
- Mobile-first, no horizontal scroll at 320px, two columns from 800px
- Orders look like paper order slips: large pickup time on the left separated by a
  dashed rule, customer / item / notes on the right
- 48px minimum touch targets, 3px focus-visible outlines, reduced-motion support
  for the spinner
- [aria-invalid="true"] gets a thick --color-error border
- Contrast must be 4.5:1 or better on every text/background pair
```

**Outcome:** A monochrome stylesheet. A grep confirmed there are no hex colors outside `:root`.

---

### Prompt 7: Wire up behavior

```text
Write js/app.js exporting initApp(doc, { delay }). It should:
- show a spinner and set aria-busy while fakeFetchOrders runs; on failure show an
  error message with a Retry button that reloads
- render orders using textContent only (never innerHTML)
- filter live as the user types in the search box; show "No data found" when
  nothing matches
- on submit: preventDefault, validate, and on errors set aria-invalid, show
  "Error: ..." text, unhide the error element and focus the first invalid field
- on success: add the order to the top, reset the form, clear the search, move
  focus to the confirmation message and call logAnalytics()
- auto-initialise only when body[data-autoinit="true"] so tests can mount it
  without side effects
Run the full suite.
```

**Outcome:** Implementation written. One suite-level failure appeared (see Prompt 8).

---

### Prompt 8: Iterative loop, fixing an error without manual edits

I pasted the real error into the chat instead of editing the code by hand.

```text
That approach caused an error. Let's revert and try a different method.

Error from `npm test`:
  TypeError: The URL must be of scheme file
  at tests/app.test.js:8  readFileSync(new URL('../index.html', import.meta.url))

The jsdom environment replaces the global URL class, so this path construction
fails. Keep the rest of the test file unchanged and load index.html using
path.resolve(process.cwd(), 'index.html') instead.
```

**Outcome:** The suite ran: **21 / 21 tests passing**.

---

### Prompt 9: Lint pass

```text
Set up ESLint (flat config, @eslint/js recommended, browser + node globals) and
make `npm run lint` use --max-warnings=0. Fix every warning in the source. Do not
disable rules to get a clean run. No unused variables or imports.
```

**Outcome:** `npm run lint` exits with zero warnings.

---

### Prompt 10: Accessibility review

```text
Review index.html, css/styles.css and js/app.js against Lighthouse accessibility
and WCAG 2.1 AA. Check specifically: every control has a programmatic label, the
button's accessible name contains its visible text, heading order, landmark
usage, color contrast of every text pair, focus visibility, keyboard-only
operation of the whole flow, and that aria-live regions announce loading, empty
and confirmation states. List problems with the exact line and the fix. Do not
change anything that already passes.
```

**Outcome:** No blocking issues. I then ran the Lighthouse accessibility audit in Chrome DevTools to confirm the score myself.

---

### Prompt 11: Documentation and deployment

```text
Write README.md covering: what the project is, how to run it with a static
server, how to run tests and lint, how to simulate a failed connection with
?fail=1, deployment steps for Vercel and Netlify (no build command, publish
directory "."), and a short list of the edge cases handled. Also add a .gitignore
that excludes node_modules and .env.
```

**Outcome:** README and .gitignore added.

## 3. Verification against the Definition of Done

| Check | Result |
|---|---|
| Code runs without fatal errors | Verified in browser |
| Linting, zero warnings, no unused imports | `npm run lint` passes |
| Happy path acceptance criteria | Covered by automated tests and manual check |
| Unhappy path: empty state, loading/error state, invalid inputs | Covered by automated tests and manual check |
| Analytics ping logged on primary action | Verified in tests and the browser console |
| XSS: input sanitized and rendered as text | Verified in tests |
| Only grayscale tokens plus one error color | No hex values outside `:root` |
| `PROMPTS.md` in repo root | This file |
| No API keys or PII hardcoded | Verified |

## 4. Reflection

- Starting with a plan-only prompt surfaced the spec contradiction (HTML/CSS stack vs. JavaScript-dependent NFRs) before any code existed.
- Small, single-goal prompts made failures easy to locate. The only real error (the jsdom `URL` issue) was fixed through the revert-and-retry loop without manual rewriting.
- Tests were written and confirmed failing before implementation, so each later prompt had an objective pass/fail signal.