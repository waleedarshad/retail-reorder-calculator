# Project context: Retail Reorder Quantity Calculator

A small web app that answers one question for a retail planner: given what we expect to sell, what we have available, and what is already on the way, how many more units should we order? One product at a time. It runs locally in the browser with no login, no database, no API and no paid services.

This is a take-home assignment. The app, the product documents and this session's transcript are all reviewed. Accuracy matters more than size: a small app that matches its documents beats a large one that does not.

## Source of truth (read these before writing any code)

- `docs/product-spec.md`: what the product does, the calculation rules (Section 7), the agreed decisions D1 to D8 (Section 11).
- `docs/app-roles.md` and `docs/jobs-to-be-done.md`: who uses it and why.
- `docs/user-stories.md`: the stories and their acceptance criteria. **These criteria are the requirements.** The "Base case" table near the top is the main test data. Exact message wordings in S-10 and the exact explanation sentences in S-8 and S-12 are tested as written.

If code and documents disagree, stop and tell me. Do not edit anything in `docs/` without asking me first.

## Stack

TypeScript, Node.js 20+, Next.js (App Router), Zod for validation, Vitest for tests. Everything runs in the browser. No database, no API routes, no environment variables.

## Rules for how we build

1. **One engine, one schema (DRY).** All calculation lives in a pure TypeScript module with no UI imports. All validation lives in one Zod schema. The UI only calls these. No maths and no validation rules inside React components.
2. **Exact arithmetic.** The app must never let floating-point error change an answer (see S-12: 0.07 x 100 must give exactly 7, not 8). Before implementing, propose your approach and wait for my approval.
3. **Test first.** Write the tests from the acceptance criteria before the engine code. Put the story ID in each test name (for example `S-5: delivery due on the last day is counted`), so tests trace back to stories.
4. **Work in small steps.** Show me a plan and wait for approval before each step. Explain the reasoning for design choices. Do not hand me large changes I have not reviewed.
5. **Keep it small.** Build only what the v1 stories (S-1 to S-12) need. Do not build the "Later" stories (S-13 to S-17).
6. **No hand-waving on failures.** If a test fails, show me the failure and the cause before fixing it.

## Commands

- Install: `npm install`
- Start: `npm run dev` (http://localhost:3000)
- Test: `npm test` (the `--passWithNoTests` flag is temporary; remove it once real tests exist so a missing test suite fails loudly)
- Type check: `npm run typecheck`
- Lint: `npm run lint`
- Production build: `npm run build`

## Notes on the scaffold

- Requires Node 20.19 or newer (Next.js 16, ESLint 9 and Vitest 4 all run on it).
- Next.js 16 is newer than much training data. Check `node_modules/next/dist/docs/` before using an API from memory.
- No Tailwind, no Google fonts and nothing fetched at build time, so the app builds and runs offline.
- Tests live beside the code in `src/lib/reorder/__tests__/` and are picked up by `src/**/*.test.ts`.
