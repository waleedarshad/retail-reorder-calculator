# Retail Reorder Quantity Calculator

A small web app that answers one question for a retail planner: **given what we expect to sell, what we can sell today and what is already on the way, how many more units of this product should we order?**

You enter the figures for one product and the app shows the recommended order quantity. It also shows the steps behind it and a plain-language explanation. The result updates as you type. Everything runs in your browser, with no login, database, API or internet connection, and nothing you type is stored or sent anywhere.

## Who it is for, and why this calculator

It is for two kinds of people in a retail business (see [`docs/app-roles.md`](docs/app-roles.md)):

- **Inventory Planners**, who decide what to reorder and how much, and have to defend the number to a manager or supplier.
- **Store or Warehouse Managers**, who know what is physically on the shelves and need to check an order against it, or work one out when the planner is away.

I chose a reorder calculator because I have worked with inventory and purchase orders, and the mistakes it prevents are real ones:
- counting stock that is reserved or damaged as available
- relying on a draft or late purchase order as if it will arrive in time
- ordering quantities a supplier will not accept

It also has real roles with different needs and plenty of edge cases to specify and test. A loan calculator was considered first and set aside (see [`transcripts/session-00.md`](transcripts/session-00.md)).

## Prerequisites

- **Node.js 20.19 or newer** (Next.js 16, ESLint 9 and Vitest 4 need it). Check with `node --version`.
- npm, which comes with Node.
- A current version of Chrome, Edge, Firefox or Safari.

No environment variables, accounts, API keys or paid services are needed.

## Install and start

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

To run the production build instead:

```bash
npm run build
npm start
```

## Try it

Enter the "Base case" from [`docs/user-stories.md`](docs/user-stories.md):

| Field | Value |
|---|---|
| Expected daily sales | 12 |
| Lead time | 10 |
| Review period | 7 |
| Safety stock | 60 |
| Stock on hand | 140 |
| Reserved | 20 |
| Unsellable | 5 |
| Pack size | 12 |
| Minimum order quantity | 50 |

Then click **Add incoming order** three times and fill in the lines:

| Quantity | Status | Arrives in |
|---|---|---|
| 80 | Confirmed | 6 |
| 100 | Confirmed | 25 |
| 40 | Draft | 5 |

The page shows **Recommended order: 72 units (6 cartons of 12)**. The first line is marked Counted. The other two are marked Not counted, each with its reason.

## Tests and checks

| Command | What it does |
|---|---|
| `npm test` | Runs the 172 unit tests (Vitest) |
| `npm run typecheck` | Type checks with TypeScript |
| `npm run lint` | Lints with ESLint |
| `npm run build` | Builds for production |

Each test name starts with the user story it checks, for example `S-12: sales 0.07 over 100 days gives a target of exactly 7 and orders 7, not 8`. That way every test traces back to an acceptance criterion.

**How the stories were verified.** A story is marked Implemented only after every one of its criteria was checked in the running app.
- **Automated checks:** 65 checks drove the real page with Playwright in the Chromium, Firefox and WebKit (Safari) browser engines, and all passed in each.
- **By hand:** I checked the app myself in a browser.
- **Not kept in the repo:** the Playwright script, so the project has no extra dependency.

## AI tools and models used

| Session | Tool and model | Used for |
|---|---|---|
| [`session-00.md`](transcripts/session-00.md) | Claude desktop app | Planning, choosing the calculator, the product documents, `CLAUDE.md` and the project scaffold |
| [`session-01.txt`](transcripts/session-01.txt) | Claude Code (VS Code extension), Claude Opus 5.5 | The engine, schema, explanation text, page, tests, verification and this README |

[`transcripts/README.md`](transcripts/README.md) explains how the transcripts are laid out.

## Code changed by hand

None. All code and configuration was written by the AI tools above, under my direction and review.

## Assumptions

**About the product** (agreed in [`docs/product-spec.md`](docs/product-spec.md), Section 11, and [`docs/user-stories.md`](docs/user-stories.md), assumptions A1 to A6):
- **Scope:** one product at a time.
- **Sales forecast:** the user supplies expected daily sales. The app does not forecast.
- **Safety stock:** entered in units.
- **Incoming orders:** a purchase order line counts only if it is confirmed and arrives within lead time + review period. A draft that is also late is reported as a draft.
- **Arrival dates:** entered as whole days from today, not calendar dates.
- **Negative available stock:** allowed when reserved + unsellable is more than stock on hand. It is used as entered, with a warning, never hidden.
- **Supplier rules:** the order is raised to the minimum order quantity first, then rounded up to whole packs. The minimum applies only when something is ordered.
- **Upper limits:** units up to 1,000,000, days up to 365, expected daily sales up to 100,000.
- **Defaults:** every field is required. Six fields start with visible defaults, and clearing one is an error, not a silent fallback.
- **Live result:** the result updates as you type, with no Calculate button.
- **Exact figures:** shown with up to 3 decimal places and no trailing zeros, so nothing is rounded for display.

**Made during the build, where the documents were silent** (each approved in [`transcripts/session-01.txt`](transcripts/session-01.txt)):
- **Number format:** only plain numbers are accepted, such as `12`, `0.5`, `.5` or `5.`. `1e3` and `1,000` are rejected with "must be a number". Spaces around a value are ignored.
- **Trailing zeros** don't count as decimal places. `1.5000` is read as 1.5, and `5.0` as the whole number 5.
- **Checking order:** each field is checked in this order, and only the first problem is shown: required, a number, the minimum, whole number or decimal places, then the upper limit. So pack size `0.5` reads "Pack size must be at least 1."
- **Field labels:** labels in messages follow the Base case table: "Reserved", "Unsellable", "Minimum order quantity".
- **Explanation wording:** S-8 gives exact sentences for only two cases. The wording for the other cases (raised to the supplier minimum, already whole cartons, surplus, exact balance) was proposed and approved before it was built.
- **Messages on first load:** a fresh page shows its "is required" messages straight away, because S-1 asks for the empty required fields to be named.
- **Browser support:** checked in the Chromium, Firefox and WebKit engines at desktop width. Small phone screens were not specifically tested, and no story asks for them.

## How it is built

All the business rules live in plain TypeScript modules in `src/lib/reorder/`. The page only calls them.

| File | Role |
|---|---|
| `schema.ts` | The one Zod schema. It turns the text typed into the form into typed input, or gives one message per invalid field. |
| `engine.ts` | The calculation from Section 7 of the product spec. It has no UI code and does no validation. |
| `explain.ts` | The words shown with a result: the headline, explanation, working steps, incoming-line labels and the out-of-balance warning. |
| `quantity.ts` | Exact number handling, explained below. |
| `src/app/reorder-calculator.tsx` | The page. Its only state is the text in the form. It has no maths and no validation rules of its own. |

**Exact arithmetic.** Expected daily sales can have up to 3 decimal places, and floating-point maths gets some of these wrong: `0.07 × 100` gives `7.000000000000001`, which would round up to an order of 8. To avoid this, the app stores every stock quantity as a whole number of thousandths of a unit. It reads daily sales straight from the digits you type, never through a float, and rounds up to whole packs using whole-number division. All of this stays far inside the range where JavaScript whole numbers are exact, even at the largest inputs allowed. So 0.07 × 100 orders exactly 7, a gap of 0.001 still orders 1 unit, and the largest case shows 74,000,000 exactly.

## Product documents

Written in this order, each building on the one before:

- [`docs/product-spec.md`](docs/product-spec.md): scope, calculation rules and the agreed decisions D1 to D8
- [`docs/app-roles.md`](docs/app-roles.md): who uses the app
- [`docs/jobs-to-be-done.md`](docs/jobs-to-be-done.md): what they are trying to get done
- [`docs/user-stories.md`](docs/user-stories.md): stories with acceptance criteria. S-1 to S-12 are Implemented. S-13 to S-17 are planned for later and marked Not implemented.
