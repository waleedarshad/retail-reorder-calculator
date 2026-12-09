# Retail Reorder Quantity Calculator

A small web app that answers one question for a retail planner: **given what we expect to sell, what we can sell today and what is already on the way, how many more units of this product should we order?**

You enter the figures for one product and the app shows the recommended order quantity. It also shows the steps behind it and a plain-language explanation. The result updates as you type. Everything runs in your browser, with no login, database, API or internet connection, and nothing you type is stored or sent anywhere.

## Requirements

- **Node.js 20.19 or newer** (Next.js 16, ESLint 9 and Vitest 4 need it). Check with `node --version`.
- npm, which comes with Node.

No environment variables, accounts or paid services are needed.

## Setup and run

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

## Checks

| Command | What it does |
|---|---|
| `npm test` | Runs the unit tests (Vitest) |
| `npm run typecheck` | Type checks with TypeScript |
| `npm run lint` | Lints with ESLint |
| `npm run build` | Builds for production |

Each test name starts with the user story it checks, for example `S-12: sales 0.07 over 100 days gives a target of exactly 7 and orders 7, not 8`. That way every test traces back to an acceptance criterion.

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

These are the source of truth for what the app does:

- [`docs/product-spec.md`](docs/product-spec.md): scope, calculation rules and the agreed decisions D1 to D8
- [`docs/app-roles.md`](docs/app-roles.md): who uses the app
- [`docs/jobs-to-be-done.md`](docs/jobs-to-be-done.md): what they are trying to get done
- [`docs/user-stories.md`](docs/user-stories.md): stories with acceptance criteria. S-1 to S-12 are built and verified in the browser. S-13 to S-17 are planned for later and not built.
