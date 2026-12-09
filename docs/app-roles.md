# App Roles

**Product:** Retail Reorder Quantity Calculator
**Status:** Draft for review
**Source:** `product-spec.md`, Sections 2 and 11 (decision D7: two roles)

This document answers one question: **who uses the app.** Why they use it is in `jobs-to-be-done.md`. How the app helps is in `user-stories.md`.

The app has no login, no accounts and no stored data (spec Section 4). Both roles therefore see the same screen. The roles differ in what each person needs from it and what it must protect them from, not in what they are allowed to open.

---

## Role 1: Inventory Planner

An **Inventory Planner** is a buyer in a retail business who decides what to reorder and how much. They work from a stock report and a list of open purchase orders, usually on a fixed ordering routine such as weekly. They are accountable for the number: a manager or a supplier may ask them to justify it. They can enter every input the calculator accepts, including the supplier's lead time, review period, safety stock, pack size, minimum order quantity and each open purchase order. They can see the recommended order quantity, the figures behind it (available stock, incoming stock counted, target stock level, shortfall), a plain-language explanation, and which purchase orders were counted and which were left out and why. They can change any input and recalculate to compare what-if cases. They must never be shown an order quantity built on missing or invalid input, and they must never have a draft or late purchase order counted silently as stock that will arrive in time.

## Role 2: Store or Warehouse Manager

A **Store or Warehouse Manager** is a person who runs a shop floor or a stockroom and knows what is physically on the shelves, but does not set purchasing policy. They check whether a reorder suggestion looks sensible, or do a quick reorder check for a few lines when the planner is not available. They can enter the stock figures they know (stock on hand, reserved, unsellable) and the supplier details they have to hand, see the recommended order quantity, and read the plain-language explanation to check it against what they see in the store. They can see how much of the physical stock is actually sellable. They must never be misled into thinking stock is healthier than it is: units that are reserved for customers or unsellable must never be counted as available stock, and a negative available stock must never be hidden.

---

## How the two roles differ

| | Inventory Planner | Store or Warehouse Manager |
|---|---|---|
| **Main concern** | Placing the right order, and being able to defend it | Checking that the answer matches the stock they can see |
| **What they know best** | Supplier terms, lead times, open purchase orders | What is on the shelves, what is reserved, what is damaged |
| **How often** | Regularly, on a set routine, for many products | Occasionally, as a check or a quick job for a few products |
| **How much they enter** | Everything, including purchase order lines | Mostly the stock figures, and supplier details only if they have them |
| **What they read first** | The recommended quantity and the counted/not-counted purchase orders | Available stock and the plain-language explanation |
| **What would harm them most** | A silently wrong order quantity (over-buying ties up cash, under-buying causes stock-outs) | An overstated available stock that hides a shortage |

## What the roles have in common

- Neither role can place an order from the app. It recommends a quantity and nothing more.
- Both need to trust the answer, so the app shows its working to both.
- In v1, nothing either role enters is saved. Closing the page clears it.

## Not covered in v1

Other kinds of people may use a reorder calculator, such as a finance approver checking budget or a supplier-facing purchaser negotiating terms. They are not roles in this version because the app does not support what they would need (cost, price breaks, approvals). They could be added later.
