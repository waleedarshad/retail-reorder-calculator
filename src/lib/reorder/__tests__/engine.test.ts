import { describe, expect, it } from "vitest";
import { calculateReorder, type IncomingLine, type ReorderInput } from "../engine";

// All stock figures in the result are whole thousandths of a unit.
// u(72) reads as "72 units" and keeps the expected values easy to check.
const u = (units: number) => units * 1000;

const PO_A: IncomingLine = { id: "PO-A", quantity: 80, status: "confirmed", arrivesInDays: 6 };
const PO_B: IncomingLine = { id: "PO-B", quantity: 100, status: "confirmed", arrivesInDays: 25 };
const PO_C: IncomingLine = { id: "PO-C", quantity: 40, status: "draft", arrivesInDays: 5 };

// The Base case from docs/user-stories.md.
const baseCase = (changes: Partial<ReorderInput> = {}): ReorderInput => ({
  dailySalesThousandths: u(12),
  leadTimeDays: 10,
  reviewPeriodDays: 7,
  safetyStock: 60,
  stockOnHand: 140,
  reserved: 20,
  unsellable: 5,
  packSize: 12,
  moq: 50,
  incoming: [PO_A, PO_B, PO_C],
  ...changes,
});

// A fresh page: the six defaulted fields at their defaults and no incoming lines.
const freshPage = (changes: Partial<ReorderInput>): ReorderInput => ({
  dailySalesThousandths: 0,
  leadTimeDays: 0,
  reviewPeriodDays: 0,
  safetyStock: 0,
  stockOnHand: 0,
  reserved: 0,
  unsellable: 0,
  packSize: 1,
  moq: 0,
  incoming: [],
  ...changes,
});

const withPoA = (changes: Partial<IncomingLine>) => [{ ...PO_A, ...changes }, PO_B, PO_C];

describe("S-1: get a recommended order quantity", () => {
  it("S-1: the Base case recommends 72 units (6 cartons of 12)", () => {
    const r = calculateReorder(baseCase());
    expect(r.orderQuantity).toBe(u(72));
    expect(r.packs).toBe(6);
    expect(r.orderNeeded).toBe(true);
  });

  it("S-1: the Base case shows every step of the working", () => {
    const r = calculateReorder(baseCase());
    expect(r.protectionPeriodDays).toBe(17);
    expect(r.expectedSales).toBe(u(204));
    expect(r.targetStock).toBe(u(264));
    expect(r.availableStock).toBe(u(115));
    expect(r.incomingCounted).toBe(u(80));
    expect(r.inventoryPosition).toBe(u(195));
    expect(r.shortfall).toBe(u(69));
  });
});

describe("S-2: know when no order is needed", () => {
  it("S-2: stock on hand 300 orders 0 with a surplus of 91", () => {
    const r = calculateReorder(baseCase({ stockOnHand: 300 }));
    expect(r.orderNeeded).toBe(false);
    expect(r.orderQuantity).toBe(0);
    expect(r.packs).toBe(0);
    expect(r.surplus).toBe(u(91));
  });

  it("S-2: stock on hand 209 gives a shortfall of exactly 0, orders 0, surplus 0", () => {
    const r = calculateReorder(baseCase({ stockOnHand: 209 }));
    expect(r.shortfall).toBe(0);
    expect(r.orderNeeded).toBe(false);
    expect(r.orderQuantity).toBe(0);
    expect(r.surplus).toBe(0);
  });

  it("S-2: the MOQ of 50 is not applied when nothing is needed", () => {
    const r = calculateReorder(baseCase({ stockOnHand: 300, moq: 50 }));
    expect(r.orderQuantity).toBe(0);
  });

  it("S-2: zero expected sales is valid and the target is the safety stock only", () => {
    const r = calculateReorder(baseCase({ dailySalesThousandths: 0 }));
    expect(r.targetStock).toBe(u(60));
    expect(r.orderQuantity).toBe(0);
  });

  it("S-2: there is no surplus when an order is needed", () => {
    expect(calculateReorder(baseCase()).surplus).toBe(0);
  });
});

describe("S-3: do a quick check with the figures I know", () => {
  it("S-3: sales 5, lead time 7, stock on hand 20 and defaults recommend 15 units", () => {
    const r = calculateReorder(
      freshPage({ dailySalesThousandths: u(5), leadTimeDays: 7, stockOnHand: 20 }),
    );
    expect(r.targetStock).toBe(u(35));
    expect(r.availableStock).toBe(u(20));
    expect(r.shortfall).toBe(u(15));
    expect(r.orderQuantity).toBe(u(15));
    expect(r.lines).toEqual([]);
  });
});

describe("S-4: see how much stock I can actually sell", () => {
  it("S-4: the Base case has 115 available (140 - 20 - 5)", () => {
    expect(calculateReorder(baseCase()).availableStock).toBe(u(115));
  });

  it("S-4: 25 on hand, 20 reserved and 5 unsellable leaves 0 available", () => {
    const r = calculateReorder(baseCase({ stockOnHand: 25, reserved: 20, unsellable: 5 }));
    expect(r.availableStock).toBe(0);
  });

  it("S-4: 10 on hand, 8 reserved and 5 unsellable gives -3 available", () => {
    const r = calculateReorder(baseCase({ stockOnHand: 10, reserved: 8, unsellable: 5 }));
    expect(r.availableStock).toBe(u(-3));
  });

  it("S-4: negative available stock is used as entered, giving 192 units (16 cartons), not 180", () => {
    const r = calculateReorder(
      baseCase({ safetyStock: 56, stockOnHand: 10, reserved: 8, unsellable: 5 }),
    );
    expect(r.targetStock).toBe(u(260));
    expect(r.availableStock).toBe(u(-3));
    expect(r.inventoryPosition).toBe(u(77));
    expect(r.shortfall).toBe(u(183));
    expect(r.orderQuantity).toBe(u(192));
    expect(r.packs).toBe(16);
  });
});

describe("S-5: know which incoming orders count", () => {
  it("S-5: in the Base case PO-A counts, PO-B is late and PO-C is a draft", () => {
    const r = calculateReorder(baseCase());
    expect(r.lines).toEqual([
      { id: "PO-A", counted: true },
      { id: "PO-B", counted: false, reason: "late" },
      { id: "PO-C", counted: false, reason: "draft" },
    ]);
    expect(r.incomingCounted).toBe(u(80));
  });

  it("S-5: a delivery due on day 17, the last day of the protection period, is counted", () => {
    const r = calculateReorder(baseCase({ incoming: withPoA({ arrivesInDays: 17 }) }));
    expect(r.lines[0]).toEqual({ id: "PO-A", counted: true });
    expect(r.incomingCounted).toBe(u(80));
    expect(r.orderQuantity).toBe(u(72));
  });

  it("S-5: a delivery due on day 18, one day too late, is not counted and the order is 156 (13 cartons)", () => {
    const r = calculateReorder(baseCase({ incoming: withPoA({ arrivesInDays: 18 }) }));
    expect(r.lines[0]).toEqual({ id: "PO-A", counted: false, reason: "late" });
    expect(r.incomingCounted).toBe(0);
    expect(r.orderQuantity).toBe(u(156));
    expect(r.packs).toBe(13);
  });

  it("S-5: a delivery arriving today (day 0) is counted", () => {
    const r = calculateReorder(baseCase({ incoming: withPoA({ arrivesInDays: 0 }) }));
    expect(r.lines[0]).toEqual({ id: "PO-A", counted: true });
  });

  it("S-5: confirming PO-C counts it, giving 120 incoming and an order of 60", () => {
    const r = calculateReorder(
      baseCase({ incoming: [PO_A, PO_B, { ...PO_C, status: "confirmed" }] }),
    );
    expect(r.lines[2]).toEqual({ id: "PO-C", counted: true });
    expect(r.incomingCounted).toBe(u(120));
    expect(r.orderQuantity).toBe(u(60));
  });

  it("S-5 (A5): a line that is both a draft and late gives the draft reason", () => {
    const r = calculateReorder(baseCase({ incoming: [{ ...PO_C, arrivesInDays: 30 }] }));
    expect(r.lines).toEqual([{ id: "PO-C", counted: false, reason: "draft" }]);
  });
});

describe("S-6: add, change and remove incoming order lines", () => {
  it("S-6: adding a confirmed line of 30 due in 10 days gives 110 incoming and an order of 60", () => {
    const added: IncomingLine = { id: "new", quantity: 30, status: "confirmed", arrivesInDays: 10 };
    const r = calculateReorder(baseCase({ incoming: [PO_A, PO_B, PO_C, added] }));
    expect(r.lines[3]).toEqual({ id: "new", counted: true });
    expect(r.incomingCounted).toBe(u(110));
    expect(r.orderQuantity).toBe(u(60));
  });

  it("S-6: removing PO-A gives 0 incoming and an order of 156", () => {
    const r = calculateReorder(baseCase({ incoming: [PO_B, PO_C] }));
    expect(r.incomingCounted).toBe(0);
    expect(r.orderQuantity).toBe(u(156));
  });

  it("S-6: removing all three lines is valid and gives an order of 156", () => {
    const r = calculateReorder(baseCase({ incoming: [] }));
    expect(r.lines).toEqual([]);
    expect(r.incomingCounted).toBe(0);
    expect(r.orderQuantity).toBe(u(156));
  });

  it("S-6: adding PO-A back with the same values returns the order to 72", () => {
    const r = calculateReorder(baseCase({ incoming: [PO_B, PO_C, PO_A] }));
    expect(r.orderQuantity).toBe(u(72));
  });
});

describe("S-7: fit the order to the supplier's pack size and minimum", () => {
  it("S-7: a shortfall of 69 is rounded up to 72, not down to 60", () => {
    const r = calculateReorder(baseCase());
    expect(r.shortfall).toBe(u(69));
    expect(r.orderQuantity).toBe(u(72));
  });

  it("S-7: a shortfall of 9 is raised to the MOQ of 50, then rounded up to 60 (5 cartons)", () => {
    const r = calculateReorder(baseCase({ safetyStock: 0 }));
    expect(r.shortfall).toBe(u(9));
    expect(r.orderQuantity).toBe(u(60));
    expect(r.packs).toBe(5);
  });

  it("S-7: an MOQ of 48 is already 4 whole cartons, so the order is 48", () => {
    const r = calculateReorder(baseCase({ safetyStock: 0, moq: 48 }));
    expect(r.orderQuantity).toBe(u(48));
    expect(r.packs).toBe(4);
  });

  it("S-7: an MOQ of 100 gives 108 units (9 cartons)", () => {
    const r = calculateReorder(baseCase({ moq: 100 }));
    expect(r.orderQuantity).toBe(u(108));
    expect(r.packs).toBe(9);
  });

  it("S-7: pack size 1 and MOQ 0 order exactly the shortfall of 69", () => {
    const r = calculateReorder(baseCase({ packSize: 1, moq: 0 }));
    expect(r.orderQuantity).toBe(u(69));
  });
});

describe("S-9: see how different assumptions change the order", () => {
  it("S-9: lead time 14 gives protection period 21, target 312 and an order of 120", () => {
    const r = calculateReorder(baseCase({ leadTimeDays: 14 }));
    expect(r.protectionPeriodDays).toBe(21);
    expect(r.targetStock).toBe(u(312));
    expect(r.orderQuantity).toBe(u(120));
  });

  it("S-9: changing lead time back to 10 returns the order to 72 (nothing stale)", () => {
    calculateReorder(baseCase({ leadTimeDays: 14 }));
    expect(calculateReorder(baseCase({ leadTimeDays: 10 })).orderQuantity).toBe(u(72));
  });

  it("S-9: safety stock 0 changes the order to 60", () => {
    expect(calculateReorder(baseCase({ safetyStock: 0 })).orderQuantity).toBe(u(60));
  });

  it("S-9: the calculation does not change the input it was given", () => {
    const input = baseCase();
    const copy = structuredClone(input);
    calculateReorder(input);
    expect(input).toEqual(copy);
  });
});

describe("S-12: handle very large and very small numbers", () => {
  it("S-12: the largest allowed inputs give exactly 74,000,000 with no float error", () => {
    const r = calculateReorder(
      freshPage({
        dailySalesThousandths: u(100_000),
        leadTimeDays: 365,
        reviewPeriodDays: 365,
        safetyStock: 1_000_000,
      }),
    );
    expect(r.targetStock).toBe(u(74_000_000));
    expect(r.orderQuantity).toBe(u(74_000_000));
  });

  it("S-12: sales 0.001 over 10 days gives target and shortfall 0.01 and orders 1 unit", () => {
    const r = calculateReorder(freshPage({ dailySalesThousandths: 1, leadTimeDays: 10 }));
    expect(r.targetStock).toBe(10);
    expect(r.shortfall).toBe(10);
    expect(r.orderQuantity).toBe(u(1));
  });

  it("S-12: sales 0.001 over 1 day gives a shortfall of 0.001 (not 0) and orders 1 unit", () => {
    const r = calculateReorder(freshPage({ dailySalesThousandths: 1, leadTimeDays: 1 }));
    expect(r.targetStock).toBe(1);
    expect(r.shortfall).toBe(1);
    expect(r.orderNeeded).toBe(true);
    expect(r.orderQuantity).toBe(u(1));
  });

  it("S-12: sales 0.07 over 100 days gives a target of exactly 7 and orders 7, not 8", () => {
    const r = calculateReorder(freshPage({ dailySalesThousandths: 70, leadTimeDays: 100 }));
    expect(r.targetStock).toBe(u(7));
    expect(r.orderQuantity).toBe(u(7));
  });

  it("S-12: refuses to return a result if a figure leaves the range where maths is exact", () => {
    expect(() =>
      calculateReorder(freshPage({ dailySalesThousandths: 2 ** 52, leadTimeDays: 365 })),
    ).toThrow();
  });
});
