# Product Spec: Retail Reorder Quantity Calculator

**Status:** v0.2, approved. Scope decisions D1 to D8 agreed (Section 11). Version 1 has been built to this spec.
**Purpose of this document:** A plain-English reference for what we are building and why. An operations or purchasing person should be able to read it and tell us whether the calculator makes sense. Version 1 has been built against it, and the App Roles, Jobs To Be Done and User Stories documents (`app-roles.md`, `jobs-to-be-done.md`, `user-stories.md`) were written from it after the scope was approved.

---

## 1. The question the app answers

> Given what we expect to sell, what we have available, and what is already on the way, **how many more units should we order?**

One product (SKU) at a time. The user enters a few numbers and gets one answer: a quantity to order, and a short explanation of how the app got there.

## 2. Who it is for

**Primary user: the inventory planner / buyer.** This is the person who decides what to reorder and in what quantity. They work from a stock report and a list of open purchase orders (POs), and they need to be able to defend the number to a manager or a supplier.

**Secondary user: the store or warehouse manager (decision D7).** They check a number a planner produced, or do a quick reorder check for a few lines. They do not set purchasing policy.

Both need to *trust* the answer. That is why the app shows its working instead of only a final number.

## 3. The job they are trying to do

When it is time to review a product's stock, the planner needs to decide how much more to buy so the shelves do not run out before the next delivery lands, without tying up cash in stock that will sit unsold, and without double-ordering stock that is already on the way.

## 4. What the first version covers

**In scope (v1)**

- **One product at a time.** The calculator works on a single product (one SKU, meaning one distinct item you stock, such as one size and colour of a water bottle). To check another product, the user enters its numbers separately.

- **Inputs.** The numbers the user types in:
  - **Expected daily sales:** how many units we expect to sell each day, on average. The user supplies this figure. The app does not forecast it. Decimals are allowed (0.5 means one unit every two days).
  - **Supplier lead time:** the number of days between placing an order and having the goods ready to sell. It includes the supplier's preparation and delivery.
  - **Review period:** the number of days between the planner's reorder checks. A planner who orders weekly enters 7. One who can order any day enters 0. It matters because an order placed today must last until the next order can arrive.
  - **Safety stock:** a cushion of extra units kept in case sales run higher than expected or a delivery is late. The user enters it in units.
  - **Stock on hand:** every unit physically present in the store or warehouse right now, whether or not it can be sold.
  - **Stock reserved:** units on hand that are already promised to someone and so cannot be sold to anyone else, such as held customer orders, click-and-collect pickups or transfers to another store.
  - **Stock unsellable:** units on hand that cannot be sold, such as damaged, expired, quarantined, or returned and waiting for inspection.
  - **Incoming purchase orders:** orders already placed with the supplier that have not arrived yet. Each line records its quantity, whether it is **confirmed** with the supplier or still a **draft**, and how many days from today it is expected. Not every line counts toward the answer (Section 6.2).
  - **Pack size:** the number of units the supplier sells in one pack or carton. Orders must be whole multiples of it. A pack size of 12 means orders of 12, 24, 36 and so on. The default is 1, meaning no packing rule.
  - **Minimum order quantity (MOQ):** the smallest total quantity the supplier will accept in one order. The default is 0, meaning no minimum.

- **Outputs.** What the user gets back:
  - **Quantity to order:** the final recommended number of units, after the minimum order and pack rounding. It can be 0.
  - **Available stock:** units we can actually sell today: stock on hand minus reserved minus unsellable.
  - **Incoming stock counted:** the part of the incoming purchase orders that the calculation relies on, meaning confirmed lines that arrive in time. Lines left out are listed with the reason.
  - **Target stock level:** how many units we want to have by the time the new order has arrived and covered us until the next review. It is expected sales over lead time plus review period, plus safety stock.
  - **Shortfall:** how far we are below the target level once available and counted incoming stock are added up, before the supplier's minimum and pack size are applied.
  - **Plain-language explanation:** a short written summary of the result that an operations reader can follow without knowing the formula.

- **Clear error messages for invalid input.** If a value is missing, negative, not a number, or outside the allowed range, the app shows a specific message next to that field saying what is wrong and what is allowed. It shows no result until every input is valid, so it never crashes and never gives a wrong answer from bad data.

- **Runs fully in the browser.** Once installed, the app works in the user's own browser with no login, no database and no internet connection. Nothing the user types is stored or sent anywhere.

**Out of scope (v1). These are candidates for "Not implemented" user stories**
- Many products at once, or importing a spreadsheet.
- Forecasting demand from past sales history, seasonality, promotions.
- Calculating safety stock from a service level or from lead-time variability.
- Costs: order cost, holding cost, price breaks, budget limits (economic order quantity).
- Saving products, history, user accounts, exporting results.
- Pulling live data from an inventory system.

## 5. Key terms

| Term | Meaning in this app |
|---|---|
| **Expected daily sales** | Units we expect to sell per day. The user enters this. We do not forecast it. |
| **Lead time** | Days from placing an order to having it available to sell. |
| **Review period** | Days between the planner's reorder checks. If you only reorder weekly, an order placed today must also last until the next one can arrive, so we cover that gap. Enter 0 if you can order any day. |
| **Protection period** | Lead time + review period. The number of days a new order must cover. |
| **Safety stock** | Extra units held as a cushion against sales running higher than expected. Entered in units. |
| **Target stock level** | The stock we want to have by the end of the protection period: expected sales over the protection period + safety stock. |
| **Available stock** | Stock we can sell today. See Section 6. |
| **Incoming stock counted** | Open purchase orders that count toward the answer. See Section 6. |
| **Inventory position** | Available stock + incoming stock counted. |
| **Shortfall** | Target stock level − inventory position. How far short we are before rounding. |
| **Pack size** | The supplier sells in multiples of this (e.g. cartons of 12). Default 1. |
| **MOQ** | Minimum order quantity the supplier will accept. Default 0 (none). |

## 6. What counts as stock (this affects whether the answer can be trusted)

### 6.1 Available stock

```
Available stock = Stock on hand − Reserved − Unsellable
```

- **Stock on hand:** the physical units counted in the stores or warehouse.
- **Reserved:** units already promised to customers (held orders, click-and-collect, transfers out). They are on the shelf but not free to sell.
- **Unsellable:** damaged, expired, returned-and-awaiting-inspection, or quarantined units. Physically present but not sellable.

Stock that is on hand but spoken for, or unsellable, would otherwise make the app think we are better covered than we are.

### 6.2 Which incoming stock counts

An incoming purchase order line counts toward the answer only when **both** are true:

1. **Confirmed.** The order has been sent to and accepted by the supplier. Draft or not-yet-sent orders do not count, because they may be changed or cancelled.
2. **Arrives within the protection period.** The expected arrival is no later than lead time + review period days from today. Stock arriving after that cannot help cover the period we are ordering for. It is shown to the user as "not counted", along with the reason, so nothing is hidden.

The user sees each incoming line marked **Counted** or **Not counted** with the reason.

## 7. The calculation rules

Given the inputs above:

1. **Protection period (days)** = lead time + review period
2. **Expected sales over the protection period** = expected daily sales × protection period
3. **Target stock level** = expected sales over the protection period + safety stock
4. **Available stock** = on hand − reserved − unsellable (Section 6.1)
5. **Incoming stock counted** = sum of confirmed lines arriving within the protection period (Section 6.2)
6. **Inventory position** = available stock + incoming stock counted
7. **Shortfall** = target stock level − inventory position
8. **If the shortfall is 0 or less → order 0.** Show the surplus and a "No order needed" message.
9. **If the shortfall is above 0:**
   1. Raise it to the **MOQ** if it is below it.
   2. Round **up** to the next whole multiple of the **pack size**.
   3. The result is the **recommended order quantity**.

**Rounding.** We keep exact figures through the calculation (daily sales can be a decimal such as 0.5) and round up only at step 9, so small rounding errors never pile up. We always round up, never down, because rounding down risks a stock-out.

### Worked example

A planner is reviewing a 750 ml insulated water bottle.

| Input | Value |
|---|---|
| Expected daily sales | 12 units/day |
| Supplier lead time | 10 days |
| Review period | 7 days (they order weekly) |
| Safety stock | 60 units |
| Stock on hand | 140 |
| Reserved for customers | 20 |
| Unsellable (damaged/quarantined) | 5 |
| Pack size | 12 (cartons of 12) |
| MOQ | 50 units |

Incoming purchase orders:

| PO | Units | Status | Arrives in | Counted? |
|---|---|---|---|---|
| PO-A | 80 | Confirmed | 6 days | **Yes**: confirmed, within 17 days |
| PO-B | 100 | Confirmed | 25 days | **No**: arrives after the 17-day protection period |
| PO-C | 40 | Draft | 5 days | **No**: not confirmed with the supplier |

Working:

1. Protection period = 10 + 7 = **17 days**
2. Expected sales = 12 × 17 = **204 units**
3. Target stock level = 204 + 60 = **264 units**
4. Available stock = 140 − 20 − 5 = **115 units**
5. Incoming counted = **80 units** (PO-A only)
6. Inventory position = 115 + 80 = **195 units**
7. Shortfall = 264 − 195 = **69 units**
8. Shortfall is above 0, so we order.
9. MOQ is 50, and 69 is above it, so no change. Round up to a multiple of 12: 69 ÷ 12 = 5.75, so 6 cartons = **72 units**

**Recommended order: 72 units (6 cartons of 12).**

Plain-language result shown to the user: *"You need 264 units to cover the next 17 days plus your safety stock of 60. You have 115 available and 80 confirmed on the way in time, leaving a gap of 69. Rounded up to full cartons of 12: order 72."*

Why the "Not counted" lines matter: if the planner had counted PO-B and PO-C, the app would have said "195 + 100 + 40 = 335, no order needed", and the shelf could run empty while the planner waited on a draft and a late delivery.

## 8. Input rules and error handling (summary)

Detailed criteria come later in the User Stories. The rules we are proposing:

- All quantities must be numbers. Empty required fields give a message naming the field.
- Stock on hand, reserved, unsellable, safety stock, MOQ: zero or more, whole units.
- Expected daily sales: zero or more. Decimals allowed.
- Lead time, review period: zero or more, whole days.
- Pack size: whole number, at least 1.
- Incoming quantity: whole number above 0. Arrival: whole days from today, zero or more. The incoming list may be empty, but a line that has been added must be completed (quantity, status, arrival) or removed.
- Expected daily sales may have up to 3 decimal places. Figures are shown with up to 3 decimal places and no trailing zeros, so nothing is rounded for display.
- Optional-looking fields start with visible default values (0, or 1 for pack size) and are still required if cleared.
- Reserved + unsellable greater than on hand is **allowed** (see D2) but triggers a visible warning that the figures do not balance.
- Very large values are rejected above a stated upper limit (see D6), with a message, rather than producing a misleading answer.
- Zero expected sales is valid. The target stock is then just the safety stock.
- Any error shows a specific message next to the field. A result is never shown while an input is invalid.

## 9. Proposed tech stack and why it fits

| Choice | Why |
|---|---|
| **Next.js (App Router) + TypeScript** | Your core stack. TypeScript catches unit and type mistakes in the calculation code. Next.js gives a standard project layout a reviewer recognises. |
| **Fully client-side. No database, no API.** | The app is a pure calculation on a handful of inputs. A database (Mongo or SQL) would add setup steps, failure modes and nothing the user needs. It also meets the "no paid accounts, API keys or cloud services" requirement by design. |
| **Calculation engine as a plain TypeScript module, separate from the UI** | One place for all the business rules (DRY). It can be tested without a browser, and the UI cannot accidentally re-implement the maths. |
| **Zod for input validation, shared by form and engine** | One schema defines what valid input is, and the same rules and messages are used everywhere. |
| **Vitest for tests** | Fast, TypeScript-native. The worked example in Section 7 becomes the first test, plus edge cases such as zero sales, surplus stock, MOQ and pack rounding. |
| **Node.js 20+, `npm install` then `npm run dev`** | A reviewer needs only Node and npm. No Docker, no environment variables. |

If it turns out that we want to deploy a public demo, a static build on a free host would work. That would be an addition, and the local run path stays the main one.

## 10. How this spec leads into the other documents

In the order the assignment requires:

1. **App Roles**: from Section 2. Who they are, what they can see and do, what the app must prevent.
2. **Jobs To Be Done**: from Section 3. Written without mentioning the app, a screen or a button.
3. **User Stories with Acceptance Criteria**: from Sections 4 to 8. Each story names the job it serves, and each has a status (Implemented or Not implemented) and testable Given/When/Then criteria, including error and boundary cases.

All three were written after this scope was approved, each reviewed before the next began.

## 11. Decisions (agreed)

All eight open decisions were settled by taking the suggested option. These are now rules of the product.

| # | Decision | Agreed rule | Effect on the result |
|---|---|---|---|
| **D1** | Which incoming orders count | Confirmed lines that arrive within lead time + review period. Draft lines and late lines are shown as "Not counted" with the reason. | In the worked example, counting all confirmed lines would give an order of 0 instead of 72. |
| **D2** | Reserved + unsellable greater than on hand | Allowed. Available stock can be negative. A visible warning says the figures do not balance and asks the user to check them. The app does not guess the cause. The negative figure is used as entered. | The order is based on the figures as entered, so a shortage is not hidden. |
| **D3** | Safety stock input | Units. Days-of-cover is a possible later story. | Simple to explain and test. |
| **D4** | MOQ and pack size | Raise to MOQ first, then round up to a whole multiple of the pack size. If the MOQ is not itself a multiple of the pack size, the result is rounded up further (MOQ 50, pack 12 gives 60). | The result always satisfies both supplier rules. |
| **D5** | Incoming arrival | Whole days from today, not a calendar date. | No time-zone or date-format problems. |
| **D6** | Input upper limits | Units up to 1,000,000, days up to 365, expected daily sales up to 100,000. Beyond these the app shows an error and no result. | Typos are caught instead of producing a misleading answer. |
| **D7** | Roles | Two roles: Inventory Planner (full use) and Store/Warehouse Manager (quick check). | Gives the roles document a real contrast. |
| **D8** | Review period | Included. Entering 0 means "I can order any day". | Matters for anyone who reorders on a schedule. |

## 12. Next step

App Roles, Jobs To Be Done, and User Stories with Acceptance Criteria have been written and approved, and the v1 stories (S-1 to S-12) are built and verified in the browser. Any further work starts from the Later stories (S-13 to S-17) in `user-stories.md`.
