import { describe, expect, it } from "vitest";
import { calculateReorder, type IncomingLine, type ReorderInput } from "../engine";
import { balanceWarning, explanation, lineLabel, orderHeadline, workingSteps } from "../explain";

// Sentences marked "exact" are worded as the stories give them. Sentences
// marked "proposed" cover cases where a story names the figures to mention
// but not the wording; they need approval before the code is written.

const u = (units: number) => units * 1000;

const PO_A: IncomingLine = { id: "PO-A", quantity: 80, status: "confirmed", arrivesInDays: 6 };
const PO_B: IncomingLine = { id: "PO-B", quantity: 100, status: "confirmed", arrivesInDays: 25 };
const PO_C: IncomingLine = { id: "PO-C", quantity: 40, status: "draft", arrivesInDays: 5 };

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

const explain = (input: ReorderInput) => explanation(input, calculateReorder(input));
const headline = (input: ReorderInput) => orderHeadline(input, calculateReorder(input));
const labels = (input: ReorderInput) => {
  const result = calculateReorder(input);
  return input.incoming.map((line, i) => lineLabel(line, result.lines[i], result));
};

describe("S-1, S-2, S-3: the recommended order headline", () => {
  it("S-1: the Base case reads \"Recommended order: 72 units (6 cartons of 12)\" (exact)", () => {
    expect(headline(baseCase())).toBe("Recommended order: 72 units (6 cartons of 12)");
  });

  it("S-3: with pack size 1 there are no cartons: \"Recommended order: 15 units\" (exact)", () => {
    const input = freshPage({ dailySalesThousandths: u(5), leadTimeDays: 7, stockOnHand: 20 });
    expect(headline(input)).toBe("Recommended order: 15 units");
  });

  it("S-12: one unit is singular: \"Recommended order: 1 unit\"", () => {
    expect(headline(freshPage({ dailySalesThousandths: 1, leadTimeDays: 1 }))).toBe(
      "Recommended order: 1 unit",
    );
  });

  it("S-7: one carton is singular: \"Recommended order: 12 units (1 carton of 12)\"", () => {
    const input = baseCase({ stockOnHand: 200, moq: 0 }); // shortfall 9
    expect(headline(input)).toBe("Recommended order: 12 units (1 carton of 12)");
  });

  it("S-12: large orders have thousands separators", () => {
    const input = freshPage({
      dailySalesThousandths: u(100_000),
      leadTimeDays: 365,
      reviewPeriodDays: 365,
      safetyStock: 1_000_000,
    });
    expect(headline(input)).toBe("Recommended order: 74,000,000 units");
  });

  it("S-2: when nothing is needed the headline reads \"No order needed\" (exact)", () => {
    expect(headline(baseCase({ stockOnHand: 300 }))).toBe("No order needed");
  });
});

describe("S-8: the plain-language explanation", () => {
  it("S-8: the Base case explanation (exact)", () => {
    expect(explain(baseCase())).toBe(
      "You need 264 units to cover the next 17 days plus your safety stock of 60. " +
        "You have 115 available and 80 confirmed on the way in time, leaving a gap of 69. " +
        "Rounded up to full cartons of 12: order 72.",
    );
  });

  it("S-12: a gap of 0.001 over 1 day is rounded up to a whole unit (exact)", () => {
    expect(explain(freshPage({ dailySalesThousandths: 1, leadTimeDays: 1 }))).toBe(
      "You need 0.001 units to cover the next 1 day. " +
        "You have 0 available and 0 confirmed on the way in time, leaving a gap of 0.001. " +
        "Orders are in whole units, so the gap is rounded up: order 1.",
    );
  });

  it("S-8: a gap of 9 raised to the minimum of 50 and rounded up to 60 (proposed)", () => {
    expect(explain(baseCase({ safetyStock: 0 }))).toBe(
      "You need 204 units to cover the next 17 days. " +
        "You have 115 available and 80 confirmed on the way in time, leaving a gap of 9. " +
        "The supplier minimum is 50, so the gap is raised to 50. " +
        "Rounded up to full cartons of 12: order 60.",
    );
  });

  it("S-7: a minimum that is already whole cartons needs no further rounding (proposed)", () => {
    expect(explain(baseCase({ safetyStock: 0, moq: 48 }))).toEqual(
      expect.stringMatching(/The supplier minimum is 48, so the gap is raised to 48: order 48\.$/),
    );
  });

  it("S-7: a whole-unit gap with pack size 1 and no minimum is ordered as it is (proposed)", () => {
    expect(explain(baseCase({ packSize: 1, moq: 0 }))).toEqual(
      expect.stringMatching(/leaving a gap of 69\. Order 69\.$/),
    );
  });

  it("S-7: a gap that is already whole cartons is not called rounded (proposed)", () => {
    // Shortfall 72 with cartons of 12: nothing to round.
    expect(explain(baseCase({ stockOnHand: 137 }))).toEqual(
      expect.stringMatching(/leaving a gap of 72\. That is 6 full cartons of 12: order 72\.$/),
    );
  });

  it("S-8: when no order is needed the explanation gives the surplus of 91 (proposed)", () => {
    expect(explain(baseCase({ stockOnHand: 300 }))).toBe(
      "You need 264 units to cover the next 17 days plus your safety stock of 60. " +
        "You have 275 available and 80 confirmed on the way in time, which is 91 more than you need. " +
        "No order needed.",
    );
  });

  it("S-2: a shortfall of exactly 0 says it is exactly what you need (proposed)", () => {
    expect(explain(baseCase({ stockOnHand: 209 }))).toEqual(
      expect.stringMatching(/in time, which is exactly what you need\. No order needed\.$/),
    );
  });
});

describe("S-8: the working steps", () => {
  const steps = (input: ReorderInput) => workingSteps(input, calculateReorder(input));

  it("S-8: the Base case shows the eight steps in order with their figures", () => {
    expect(steps(baseCase())).toEqual([
      { label: "Protection period", value: "17 days" },
      { label: "Expected sales over the protection period", value: "204" },
      { label: "Target stock level", value: "264" },
      { label: "Available stock", value: "115" },
      { label: "Incoming stock counted", value: "80" },
      { label: "Inventory position", value: "195" },
      { label: "Shortfall", value: "69" },
      { label: "Recommended order", value: "72 units (6 cartons of 12)" },
    ]);
  });

  it("S-2: when no order is needed the shortfall step shows the surplus of 91 and the order is 0", () => {
    const result = steps(baseCase({ stockOnHand: 300 }));
    expect(result[6]).toEqual({ label: "Surplus", value: "91" });
    expect(result[7]).toEqual({ label: "Recommended order", value: "0 units" });
  });

  it("S-2: a shortfall of exactly 0 shows a surplus of 0", () => {
    expect(steps(baseCase({ stockOnHand: 209 }))[6]).toEqual({ label: "Surplus", value: "0" });
  });

  it("S-12: small figures are shown exactly: target and shortfall 0.01, order 1 unit", () => {
    const result = steps(freshPage({ dailySalesThousandths: 1, leadTimeDays: 10 }));
    expect(result[2]).toEqual({ label: "Target stock level", value: "0.01" });
    expect(result[6]).toEqual({ label: "Shortfall", value: "0.01" });
    expect(result[7]).toEqual({ label: "Recommended order", value: "1 unit" });
  });

  it("S-4: negative available stock is shown as entered", () => {
    const input = baseCase({ stockOnHand: 10, reserved: 8, unsellable: 5 });
    expect(steps(input)[3]).toEqual({ label: "Available stock", value: "-3" });
  });
});

describe("S-5: incoming line labels", () => {
  it("S-5: the Base case lines are labelled with their reasons (exact)", () => {
    expect(labels(baseCase())).toEqual([
      "Counted",
      "Not counted: arrives in 25 days, after the 17-day protection period",
      "Not counted: draft order, not confirmed with the supplier",
    ]);
  });

  it("S-5: PO-A due on day 18 reads \"arrives in 18 days, after the 17-day protection period\" (exact)", () => {
    const input = baseCase({ incoming: [{ ...PO_A, arrivesInDays: 18 }] });
    expect(labels(input)).toEqual([
      "Not counted: arrives in 18 days, after the 17-day protection period",
    ]);
  });

  it("S-5: a line due in 1 day is singular", () => {
    const input = freshPage({ incoming: [{ ...PO_A, arrivesInDays: 1 }] });
    expect(labels(input)).toEqual([
      "Not counted: arrives in 1 day, after the 0-day protection period",
    ]);
  });
});

describe("S-4: the out-of-balance warning", () => {
  it("S-4: 10 on hand, 8 reserved and 5 unsellable gives the warning (exact)", () => {
    const input = baseCase({ stockOnHand: 10, reserved: 8, unsellable: 5 });
    expect(balanceWarning(calculateReorder(input))).toBe(
      "Reserved and unsellable stock add up to 3 units more than stock on hand. " +
        "These figures do not balance, so please check them. " +
        "Available stock is shown as -3 and is used as entered.",
    );
  });

  it("S-4: out of balance by 1 is singular", () => {
    const input = baseCase({ stockOnHand: 12, reserved: 8, unsellable: 5 });
    expect(balanceWarning(calculateReorder(input))).toEqual(
      expect.stringMatching(/^Reserved and unsellable stock add up to 1 unit more than stock on hand\./),
    );
  });

  it("S-4: available stock of exactly 0 gives no warning", () => {
    const input = baseCase({ stockOnHand: 25, reserved: 20, unsellable: 5 });
    expect(balanceWarning(calculateReorder(input))).toBeNull();
  });

  it("S-4: the Base case gives no warning", () => {
    expect(balanceWarning(calculateReorder(baseCase()))).toBeNull();
  });
});
