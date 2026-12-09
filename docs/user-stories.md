# User Stories with Acceptance Criteria

**Product:** Retail Reorder Quantity Calculator
**Status:** Approved. The v1 stories (S-1 to S-12) are built and verified in the browser. The Later stories (S-13 to S-17) are not built.
**Builds on:** `app-roles.md` and `jobs-to-be-done.md` (both approved), and `product-spec.md`.

Each story names the job it serves, and each job belongs to a role. A story that serves no job is not included. Where both roles need the same behaviour, it is written once and linked to every job it serves.

## How to read the status

Status describes **what the app does today**. A story is marked "Implemented" only if every one of its criteria passed when checked in the browser. All twelve v1 stories (S-1 to S-12) have been built, and every criterion was checked in the running app, both by automated browser checks and by hand, so each is marked **"Implemented"**. The five "Later" stories (S-13 to S-17) have not been built and stay **"Not implemented"**.

Each story also has a **Planned for** field: **v1** (we intend to build and verify it) or **Later** (a direction we are not building in this version).

## Assumptions (agreed)

| # | Assumption | Why it matters |
|---|---|---|
| A1 | The result updates **live** as the user types. There is no Calculate button. | Makes what-if checks fast (J-5). Stories S-9 and S-11 are written this way. |
| A2 | **Every field is required.** Six fields start pre-filled with **visible default values** (review period 0, safety stock 0, reserved 0, unsellable 0, pack size 1, minimum order quantity 0), each with a small hint under it such as "Default: 0". Expected daily sales, lead time and stock on hand start empty. The incoming-order list may be empty, but a line that has been added must be completed or removed. | A planner never gets a number built on a silently missing value, defaults are never hidden, and a manager can still do a quick check by filling in three fields (S-3). |
| A3 | Figures on screen are shown with up to **3 decimal places**, with trailing zeros dropped (0.5 not 0.500, 12 not 12.000). Because daily sales have at most 3 decimal places and every other quantity is whole, every figure the app shows is exact: nothing is rounded for display. The order quantity is always worked out from the exact figures. | A real shortfall of 0.001 is never displayed as 0, and the planner can see why one unit is recommended (S-8, S-12). |
| A4 | Expected daily sales accept up to **3 decimal places**. All other quantities are whole numbers. | Keeps decimal input bounded and testable. |
| A5 | If an incoming order line is both a draft and late, the **draft** reason is the one shown. | One clear reason per line. |
| A6 | The exact message wordings in S-10 are the wording we test against. | Criteria must be checkable without interpretation. |

## Base case (used in many criteria)

To avoid repeating the same numbers, the criteria refer to this "Base case": the 750 ml insulated water bottle from the spec. Where a criterion says "Base case with X changed", only X differs.

| Input | Value |
|---|---|
| Expected daily sales | 12 |
| Lead time | 10 days |
| Review period | 7 days |
| Safety stock | 60 |
| Stock on hand | 140 |
| Reserved | 20 |
| Unsellable | 5 |
| Pack size | 12 |
| Minimum order quantity (MOQ) | 50 |
| Incoming line PO-A | 80 units, Confirmed, arrives in 6 days |
| Incoming line PO-B | 100 units, Confirmed, arrives in 25 days |
| Incoming line PO-C | 40 units, Draft, arrives in 5 days |

**Base case results:** protection period 17 days, expected sales over that period 204, target stock level 264, available stock 115, incoming stock counted 80, inventory position 195, shortfall 69, **recommended order 72 units (6 cartons of 12)**.

---

# Stories for v1

## S-1: Get a recommended order quantity

**Serves:** J-1, J-9  |  **Role:** Inventory Planner or Store or Warehouse Manager  |  **Planned for:** v1  |  **Status:** Implemented

As an Inventory Planner or Store or Warehouse Manager, I want to enter what we expect to sell, what we have and what is on the way, and see how many more units to order, so that I can keep the product in stock without over-buying.

- **Given** the Base case is entered, **when** all fields are valid, **then** the page shows **Recommended order: 72 units (6 cartons of 12)**.
- **Given** the Base case is entered, **then** the page also shows protection period **17 days**, target stock level **264**, available stock **115**, incoming stock counted **80**, shortfall **69**.
- **Given** the page has just loaded and no values are entered, **then** no recommended order is shown and the page tells me which required fields are empty.

## S-2: Know when no order is needed

**Serves:** J-1, J-7  |  **Role:** Inventory Planner or Store or Warehouse Manager  |  **Planned for:** v1  |  **Status:** Implemented

As an Inventory Planner or Store or Warehouse Manager, I want to be told clearly when I have enough stock, so that I do not order units I do not need.

- **Given** the Base case with stock on hand changed to 300, **then** the recommended order is **0** and the page says **No order needed**, and shows a surplus of **91** units.
- **Given** the Base case with stock on hand changed to 209 (shortfall exactly 0), **then** the recommended order is **0**, the page says **No order needed**, and the surplus is **0**.
- **Given** the Base case with stock on hand changed to 300 and the MOQ still 50, **then** the recommended order is **0**, not 50 (the supplier minimum applies only when something is ordered).
- **Given** the Base case with expected daily sales changed to 0, **then** the target stock level is **60** (the safety stock only), the recommended order is **0**, and no error is shown (zero sales is valid).

## S-3: Do a quick check with the figures I know

**Serves:** J-9  |  **Role:** Store or Warehouse Manager  |  **Planned for:** v1  |  **Status:** Implemented

As a Store or Warehouse Manager, I want to get a sensible quantity by entering only the few figures I know, so that I can keep a product stocked when the planner is away.

- **Given** a fresh page, **then** review period, safety stock, reserved, unsellable and minimum order quantity each **show the value 0** and pack size **shows the value 1**, as real values in the fields (not faint placeholder text), and each of these six fields has a small hint beneath it reading **"Default: 0"** (or **"Default: 1"** for pack size).
- **Given** a fresh page, **then** expected daily sales, lead time and stock on hand are empty.
- **Given** a fresh page, **when** I clear a pre-filled field such as safety stock, **then** the message **"Safety stock is required."** appears and no result is shown (a default is a starting value, not a silent fallback).
- **Given** a fresh page, **when** I enter expected daily sales **5**, lead time **7 days** and stock on hand **20** and change nothing else, **then** the page shows target stock level **35**, available stock **20**, shortfall **15** and **Recommended order: 15 units**.
- **Given** that same input, **then** the incoming-order section is empty and no error is shown for it (having no incoming orders is valid).

## S-4: See how much stock I can actually sell

**Serves:** J-7, J-8  |  **Role:** Store or Warehouse Manager (also useful to the Inventory Planner)  |  **Planned for:** v1  |  **Status:** Implemented

As a Store or Warehouse Manager, I want to see how much of the stock on hand I can actually sell, so that I see the real position and not the physical count.

- **Given** the Base case, **then** available stock shows **115** (140 on hand, minus 20 reserved, minus 5 unsellable).
- **Given** the Base case with stock on hand **25**, reserved **20** and unsellable **5**, **then** available stock shows **0** and no warning appears.
- **Given** the Base case with stock on hand **10**, reserved **8** and unsellable **5** (the figures are out of balance by 3 units), **then** available stock shows **-3**, and a warning appears: **"Reserved and unsellable stock add up to 3 units more than stock on hand. These figures do not balance, so please check them. Available stock is shown as -3 and is used as entered."**
- **Given** that same input, **then** the warning does **not** say why the figures are out of balance (for example it does not say stock is owed to customers), because the app cannot know the cause.
- **Given** the Base case with safety stock changed to **56**, stock on hand **10**, reserved **8** and unsellable **5**, **then** target stock level is **260**, available stock is **-3**, inventory position is **77**, shortfall is **183** and the recommended order is **192 units (16 cartons)**. (If -3 were treated as 0 the shortfall would be 180 and the order 180, so this case shows the negative figure is used as entered and not hidden.)
- **Given** I then change stock on hand to 140, reserved to 20 and unsellable to 5, **then** the warning disappears and available stock shows **115**.

## S-5: Know which incoming orders count

**Serves:** J-2  |  **Role:** Inventory Planner  |  **Planned for:** v1  |  **Status:** Implemented

As an Inventory Planner, I want to see which incoming orders are counted toward the answer and which are left out, with the reason, so that I do not buy stock that is already on the way and do not rely on stock that may not arrive in time.

- **Given** the Base case, **then** PO-A is labelled **Counted**; PO-B is labelled **Not counted: arrives in 25 days, after the 17-day protection period**; PO-C is labelled **Not counted: draft order, not confirmed with the supplier**; and incoming stock counted shows **80**.
- **Given** the Base case with PO-A arriving in **17 days** (exactly the last day of the protection period), **then** PO-A is labelled **Counted**, incoming stock counted is **80**, and the recommended order is **72**.
- **Given** the Base case with PO-A arriving in **18 days** (one day too late), **then** PO-A is labelled **Not counted: arrives in 18 days, after the 17-day protection period**, incoming stock counted is **0**, and the recommended order is **156 units (13 cartons)**.
- **Given** the Base case with PO-A arriving in **0 days** (today), **then** PO-A is labelled **Counted**.
- **Given** the Base case with PO-C changed from Draft to **Confirmed**, **then** PO-C is labelled **Counted**, incoming stock counted is **120**, and the recommended order is **60 units**.

## S-6: Add, change and remove incoming order lines

**Serves:** J-2  |  **Role:** Inventory Planner  |  **Planned for:** v1  |  **Status:** Implemented

As an Inventory Planner, I want to list the orders I already have with the supplier and change them as I learn more, so that the answer always matches what is actually on the way.

- **Given** the Base case, **when** I add a line with quantity **30**, status **Confirmed**, arrives in **10 days**, **then** it appears in the list labelled **Counted** and incoming stock counted becomes **110** and the recommended order updates to **60 units**.
- **Given** the Base case, **when** I remove PO-A, **then** the line disappears, incoming stock counted becomes **0** and the recommended order becomes **156 units**.
- **Given** the Base case, **when** I remove all three lines, **then** no error is shown, incoming stock counted is **0** and the recommended order is **156 units**.
- **Given** I remove a line and then add it again with the same values, **then** the recommended order returns to **72 units**.
- **Given** the Base case, **when** I add a new line and leave it empty, **then** the line shows **"Quantity is required."**, **"Status is required."** and **"Arrives in is required."**, no recommended order is shown, and the page shows **"Fix the highlighted fields to see your result."**
- **Given** a new line with only the quantity **30** filled in, **then** the line shows **"Status is required."** and **"Arrives in is required."** and no result is shown.
- **Given** an incomplete line, **when** I remove it, **then** its messages disappear and the recommended order returns to **72 units**.
- **Given** an incomplete line, **when** I complete it (quantity **30**, status **Confirmed**, arrives in **10 days**), **then** the messages disappear and the result is shown (**60 units**).
- **Given** a fresh page with no incoming lines, **then** no message is shown about incoming orders (an empty list is valid).

## S-7: Fit the order to the supplier's pack size and minimum

**Serves:** J-4  |  **Role:** Inventory Planner  |  **Planned for:** v1  |  **Status:** Implemented

As an Inventory Planner, I want the recommended quantity to respect the supplier's pack size and minimum order, so that I can place an order the supplier will accept without redoing the sums.

- **Given** the Base case, **then** the shortfall is 69 and the recommended order is **72 units (6 cartons of 12)**, rounded **up**, not down to 60.
- **Given** the Base case with safety stock changed to **0** (a small order: shortfall **9**), **then** the recommended order is **60 units (5 cartons of 12)**, and the page explains that the shortfall of 9 was raised to the minimum of 50 and then rounded up to full cartons.
- **Given** the Base case with safety stock **0** and the MOQ changed to **48**, **then** the recommended order is **48 units (4 cartons)**, because 48 is already a whole number of cartons.
- **Given** the Base case with the MOQ changed to **100**, **then** the recommended order is **108 units (9 cartons)**.
- **Given** the Base case with pack size changed to **1** and MOQ changed to **0**, **then** the recommended order is **69 units**, equal to the shortfall.

## S-8: See the working behind the number

**Serves:** J-3, J-8  |  **Role:** Inventory Planner or Store or Warehouse Manager  |  **Planned for:** v1  |  **Status:** Implemented

As an Inventory Planner or Store or Warehouse Manager, I want to see how the recommended quantity was reached in plain language, so that I can defend it or check it against what I see.

- **Given** the Base case, **then** the page shows the steps in order with their figures: protection period 17, expected sales 204, target stock level 264, available stock 115, incoming stock counted 80, inventory position 195, shortfall 69, recommended order 72.
- **Given** the Base case, **then** the explanation reads exactly: **"You need 264 units to cover the next 17 days plus your safety stock of 60. You have 115 available and 80 confirmed on the way in time, leaving a gap of 69. Rounded up to full cartons of 12: order 72."**
- **Given** the Base case with safety stock changed to 0, **then** the explanation mentions the gap of **9**, the supplier minimum of **50**, and the final order of **60**.
- **Given** the Base case with stock on hand changed to 300, **then** the explanation says no order is needed and mentions the surplus of **91**.
- **Given** the pack size is 1 and the shortfall is not a whole number, **then** the explanation says the gap was **rounded up to a whole unit** and states the gap and the order (see the one-day example in S-12).

## S-9: See how different assumptions change the order

**Serves:** J-5  |  **Role:** Inventory Planner  |  **Planned for:** v1  |  **Status:** Implemented

As an Inventory Planner, I want to change an assumption and see the order update straight away, so that I can decide how much risk of running short I am willing to carry.

- **Given** the Base case, **when** I change lead time from 10 to **14**, **then** without any further action the protection period becomes **21**, the target stock level **312**, and the recommended order **120 units**.
- **Given** that result, **when** I change lead time back to **10**, **then** the recommended order returns to **72 units** (nothing stale is left over).
- **Given** the Base case, **when** I change safety stock from 60 to **0**, **then** the recommended order changes to **60 units**.
- **Given** I change one value, **then** the values I have not touched stay exactly as I entered them.

## S-10: Be told when a figure cannot be right

**Serves:** J-6  |  **Role:** Inventory Planner (the same protection applies to the Store or Warehouse Manager in J-9)  |  **Planned for:** v1  |  **Status:** Implemented

As an Inventory Planner, I want to be told right away when a figure cannot be right, so that a typing or copying mistake never decides how much I buy.

- **Given** a field is empty, **then** the message next to it reads **"[Field] is required."** (for example **"Expected daily sales is required."**).
- **Given** I type something that is not a number (for example "abc") in stock on hand, **then** the message reads **"Stock on hand must be a number."**
- **Given** I enter a negative value, **then** the message reads **"[Field] must be 0 or more."** (for example **"Stock on hand must be 0 or more."**), except pack size, which reads **"Pack size must be at least 1."**, and an incoming line quantity, which reads **"Quantity must be at least 1."**
- **Given** I enter a decimal such as 2.5 in a whole-number field, **then** the message reads **"[Field] must be a whole number."**
- **Given** I enter more than three decimal places in expected daily sales (for example 0.0001), **then** the message reads **"Expected daily sales can have at most 3 decimal places."**
- **Given** I enter a value above the limit, **then** the message names the limit: **"Stock on hand cannot be more than 1,000,000 units."**, **"Lead time cannot be more than 365 days."**, **"Expected daily sales cannot be more than 100,000 units."** The same limits apply to the other unit fields (1,000,000) and day fields (365).
- **Given** stock on hand is exactly **1,000,000**, **then** it is accepted. **Given** it is **1,000,001**, **then** it is rejected with the message above.
- **Given** any field has an error, **then** the field is visibly highlighted and no recommended order is shown. The page shows **"Fix the highlighted fields to see your result."**
- **Given** an incoming line has quantity **0**, **then** the message **"Quantity must be at least 1."** appears on that line and no result is shown.

## S-11: Recover after a mistake

**Serves:** J-6  |  **Role:** Inventory Planner or Store or Warehouse Manager  |  **Planned for:** v1  |  **Status:** Implemented

As an Inventory Planner or Store or Warehouse Manager, I want to correct a bad value and carry on from where I was, so that one slip does not make me start again or leave me looking at an old answer.

- **Given** the Base case is showing **72**, **when** I change lead time to **-5**, **then** the message **"Lead time must be 0 or more."** appears next to lead time, the recommended order of 72 is **no longer shown** (it is not left on screen as if still valid), and the page shows **"Fix the highlighted fields to see your result."**
- **Given** that error, **then** every other field still shows the value I entered (nothing is cleared or reset).
- **Given** that error, **when** I change lead time to **10**, **then** the message disappears, the highlight is removed and the recommended order **72 units** is shown again, with no reload.
- **Given** the Base case, **when** I clear stock on hand and also set pack size to 0, **then** both messages are shown ("Stock on hand is required." and "Pack size must be at least 1.") and no result is shown. **When** I fix only stock on hand, **then** the pack-size message remains and the result is still hidden. **When** I fix pack size as well, **then** the result appears.
- **Given** the Base case, **when** I set the quantity on PO-A to 0 and then correct it to 80, **then** the result returns to **72 units**.

## S-12: Handle very large and very small numbers

**Serves:** J-1, J-6  |  **Role:** Inventory Planner or Store or Warehouse Manager  |  **Planned for:** v1  |  **Status:** Implemented

As an Inventory Planner or Store or Warehouse Manager, I want the answer to stay correct at the extremes, so that I can trust it for unusual products.

- **Given** expected daily sales **100,000**, lead time **365**, review period **365**, safety stock **1,000,000**, stock on hand **0**, reserved **0**, unsellable **0**, pack size **1**, MOQ **0** and no incoming lines, **then** the target stock level is **74,000,000** and the recommended order is **74,000,000 units**, shown with thousands separators and without scientific notation or rounding errors.
- **Given** expected daily sales **0.001**, lead time **10**, review period **0**, safety stock **0**, stock on hand **0**, reserved **0**, unsellable **0**, pack size **1**, MOQ **0** and no incoming lines, **then** the target stock level and shortfall show **0.01** and the recommended order is **1 unit** (a tiny positive shortfall is rounded up, not ignored).
- **Given** expected daily sales **0.001**, lead time **1** day, review period **0**, safety stock **0**, stock on hand **0**, reserved **0**, unsellable **0**, pack size **1**, MOQ **0** and no incoming lines, **then** the target stock level shows **0.001**, the shortfall shows **0.001** (not 0), the recommended order is **1 unit**, and the explanation reads exactly: **"You need 0.001 units to cover the next 1 day. You have 0 available and 0 confirmed on the way in time, leaving a gap of 0.001. Orders are in whole units, so the gap is rounded up: order 1."**, so the planner can see why one unit is recommended.
- **Given** any figure the app shows, **then** it has at most three decimal places and no trailing zeros (for example 0.5, 12, 0.001).
- **Given** expected daily sales **0.07**, lead time **100**, review period **0**, safety stock **0**, stock on hand **0**, reserved **0**, unsellable **0**, pack size **1**, MOQ **0** and no incoming lines, **then** the target stock level is exactly **7** and the recommended order is **7 units**, not 8. (Computers store 0.07 × 100 as 7.000000000000001. The app must not let that tiny error add an extra unit.)

---

# Stories for later (not building in this version)

These show where the product could go. They are marked **Not implemented** and **Later**, and we will not describe them as built.

## S-13: Enter safety stock as days of sales

**Serves:** J-1  |  **Role:** Inventory Planner  |  **Planned for:** Later  |  **Status:** Not implemented

As an Inventory Planner, I want to set safety stock as a number of days of sales, so that it adjusts automatically when my expected sales change.

- **Given** expected daily sales 12 and safety stock set to 5 days, **then** the safety stock used is 60 units.
- **Given** I change expected daily sales to 20, **then** the safety stock used becomes 100 units without my editing it.

## S-14: Enter arrival dates for incoming orders

**Serves:** J-2  |  **Role:** Inventory Planner  |  **Planned for:** Later  |  **Status:** Not implemented

As an Inventory Planner, I want to give each incoming order's arrival as a calendar date, so that I can copy dates straight from the purchase order.

- **Given** today is 2026-12-09 and an incoming line is due 2026-12-15, **then** it is treated as arriving in 6 days.
- **Given** a date in the past, **then** a message tells me the arrival date cannot be before today.

## S-15: Order for several products at once

**Serves:** J-1  |  **Role:** Inventory Planner  |  **Planned for:** Later  |  **Status:** Not implemented

As an Inventory Planner, I want to work out orders for many products in one go, so that I can finish a whole review quickly.

- **Given** a file listing three products with their figures, **when** I load it, **then** I see a recommended order for each product.
- **Given** one product in the file has an invalid value, **then** that product shows an error and the others still show their results.

## S-16: Copy or print the working

**Serves:** J-3  |  **Role:** Inventory Planner  |  **Planned for:** Later  |  **Status:** Not implemented

As an Inventory Planner, I want to copy or print the result and its working, so that I can send it to a manager or supplier who questions the order.

- **Given** the Base case, **when** I copy the summary, **then** the clipboard contains the inputs, the steps and the recommended order of 72.

## S-17: Compare two sets of assumptions side by side

**Serves:** J-5  |  **Role:** Inventory Planner  |  **Planned for:** Later  |  **Status:** Not implemented

As an Inventory Planner, I want to see two sets of assumptions next to each other, so that I can compare the orders they lead to without changing values back and forth.

- **Given** the Base case in column A and lead time 14 in column B, **then** column A shows 72 and column B shows 120.

---

# Traceability

| Job | Role | Stories |
|---|---|---|
| J-1 | Inventory Planner | S-1, S-2, S-12, S-13, S-15 |
| J-2 | Inventory Planner | S-5, S-6, S-14 |
| J-3 | Inventory Planner | S-8, S-16 |
| J-4 | Inventory Planner | S-7 |
| J-5 | Inventory Planner | S-9, S-17 |
| J-6 | Inventory Planner | S-10, S-11, S-12 |
| J-7 | Store or Warehouse Manager | S-2, S-4 |
| J-8 | Store or Warehouse Manager | S-4, S-8 |
| J-9 | Store or Warehouse Manager | S-1, S-3 |

Every job has at least one v1 story. Every story names at least one job.
