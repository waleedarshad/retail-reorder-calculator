# Jobs To Be Done

**Product:** Retail Reorder Quantity Calculator
**Status:** Draft for review
**Builds on:** `app-roles.md` (approved)

This document answers one question: **why people use the app.** A job is what the person needs to get done whether or not the app exists, so no job mentions the app, a screen, a button or a feature. How the app helps with each job is in `user-stories.md`.

Format: "When [situation], I want to [motivation], so I can [expected outcome]." Each job names the role it belongs to.

---

## Inventory Planner

**J-1 (Inventory Planner).** When it is time to review a product on my ordering routine, I want to know how many more units to buy to keep it in stock until the next delivery I could order can arrive, so I can avoid running out without tying up cash in stock that will sit unsold.

**J-2 (Inventory Planner).** When I already have orders placed with a supplier, I want to know which of them I can truly rely on to arrive in time, so I can avoid buying stock that is already on the way and avoid counting on stock that may not arrive.

**J-3 (Inventory Planner).** When a manager or a supplier questions how much I decided to order, I want to explain exactly how I reached that quantity, so I can defend my decision with facts instead of a guess.

**J-4 (Inventory Planner).** When a supplier sells only in fixed pack sizes or sets a minimum order, I want the quantity I plan to buy to fit those terms, so I can place an order the supplier will accept without redoing the sums.

**J-5 (Inventory Planner).** When I am unsure how sales or delivery times will turn out, I want to see how different assumptions change the amount I should buy, so I can decide how much risk of running short I am willing to carry.

**J-6 (Inventory Planner).** When I am working from stock figures copied from reports under time pressure, I want to catch figures that cannot be right before they shape a purchase, so I can avoid ordering the wrong amount because of a typing or copying mistake.

## Store or Warehouse Manager

**J-7 (Store or Warehouse Manager).** When I worry that a product will run short, I want to know how much of the stock in my store or stockroom I can actually sell, so I can see the real position instead of the physical count.

**J-8 (Store or Warehouse Manager).** When a planned order does not match what I see on the shelves, I want to check the order quantity against the stock figures I know, so I can either challenge it or agree with confidence.

**J-9 (Store or Warehouse Manager).** When the person who normally orders is away and a product is running low, I want to work out a sensible quantity to reorder myself, so I can keep the product stocked without needing purchasing expertise.

---

## Traceability

| Role | Jobs |
|---|---|
| Inventory Planner | J-1, J-2, J-3, J-4, J-5, J-6 |
| Store or Warehouse Manager | J-7, J-8, J-9 |

Every job belongs to exactly one role. In `user-stories.md`, every story will name the job it serves, and a story that serves no job will not be included.

## Self-check: are these jobs or features?

Each job passes these tests:

- It can be read without mentioning a calculator, a button, a field, a page or a result.
- It would still be true if the planner used a paper stock book and a pencil.
- The outcome is something the person cares about in their work (stock not running out, cash not tied up, a defensible decision), not something the app does.

## Jobs deliberately left out of v1

These are real jobs, but the spec puts what they need out of scope (spec Section 4):

- Ordering many products in one go.
- Estimating demand from past sales.
- Keeping within a purchasing budget or comparing supplier prices.

They can appear as "Not implemented" stories later if we want to show where the product could go, but we will not claim them as built.
