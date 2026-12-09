import { describe, expect, it } from "vitest";
import { calculateReorder } from "../engine";
import {
  DEFAULT_FORM_VALUES,
  validateReorderForm,
  type IncomingLineFormValues,
  type ReorderFormValues,
} from "../schema";

// The form holds exactly what the user typed, as text. The schema turns valid
// text into the engine's typed input, or returns one message per bad field.

const PO_A: IncomingLineFormValues = { id: "PO-A", quantity: "80", status: "confirmed", arrivesInDays: "6" };
const PO_B: IncomingLineFormValues = { id: "PO-B", quantity: "100", status: "confirmed", arrivesInDays: "25" };
const PO_C: IncomingLineFormValues = { id: "PO-C", quantity: "40", status: "draft", arrivesInDays: "5" };
const EMPTY_LINE: IncomingLineFormValues = { id: "new", quantity: "", status: "", arrivesInDays: "" };

const baseCase = (changes: Partial<ReorderFormValues> = {}): ReorderFormValues => ({
  dailySales: "12",
  leadTime: "10",
  reviewPeriod: "7",
  safetyStock: "60",
  stockOnHand: "140",
  reserved: "20",
  unsellable: "5",
  packSize: "12",
  moq: "50",
  incoming: [PO_A, PO_B, PO_C],
  ...changes,
});

/** The messages for an input, or {} if it is valid. */
const errorsFor = (values: ReorderFormValues) => {
  const result = validateReorderForm(values);
  return result.success ? {} : result.errors;
};

/** The single message for one field changed from the Base case. */
const messageFor = (field: keyof Omit<ReorderFormValues, "incoming">, text: string) =>
  errorsFor(baseCase({ [field]: text }))[field];

const FIELDS = [
  ["dailySales", "Expected daily sales"],
  ["leadTime", "Lead time"],
  ["reviewPeriod", "Review period"],
  ["safetyStock", "Safety stock"],
  ["stockOnHand", "Stock on hand"],
  ["reserved", "Reserved"],
  ["unsellable", "Unsellable"],
  ["packSize", "Pack size"],
  ["moq", "Minimum order quantity"],
] as const;

const WHOLE_FIELDS = FIELDS.filter(([field]) => field !== "dailySales");
const ZERO_OR_MORE_FIELDS = FIELDS.filter(([field]) => field !== "packSize");
const UNIT_FIELDS = [
  ["safetyStock", "Safety stock"],
  ["stockOnHand", "Stock on hand"],
  ["reserved", "Reserved"],
  ["unsellable", "Unsellable"],
  ["packSize", "Pack size"],
  ["moq", "Minimum order quantity"],
] as const;

describe("S-1: valid input reaches the engine", () => {
  it("S-1: the Base case is valid and gives a recommended order of 72", () => {
    const result = validateReorderForm(baseCase());
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.input).toEqual({
      dailySalesThousandths: 12_000,
      leadTimeDays: 10,
      reviewPeriodDays: 7,
      safetyStock: 60,
      stockOnHand: 140,
      reserved: 20,
      unsellable: 5,
      packSize: 12,
      moq: 50,
      incoming: [
        { id: "PO-A", quantity: 80, status: "confirmed", arrivesInDays: 6 },
        { id: "PO-B", quantity: 100, status: "confirmed", arrivesInDays: 25 },
        { id: "PO-C", quantity: 40, status: "draft", arrivesInDays: 5 },
      ],
    });
    expect(calculateReorder(result.input).orderQuantity).toBe(72_000);
  });

  it("S-1: a fresh page names every empty required field and gives no result", () => {
    expect(validateReorderForm(DEFAULT_FORM_VALUES).success).toBe(false);
    expect(errorsFor(DEFAULT_FORM_VALUES)).toEqual({
      dailySales: "Expected daily sales is required.",
      leadTime: "Lead time is required.",
      stockOnHand: "Stock on hand is required.",
    });
  });
});

describe("S-3: do a quick check with the figures I know", () => {
  it("S-3: a fresh page starts with 0 in five fields, 1 in pack size and no incoming lines", () => {
    expect(DEFAULT_FORM_VALUES).toEqual({
      dailySales: "",
      leadTime: "",
      reviewPeriod: "0",
      safetyStock: "0",
      stockOnHand: "",
      reserved: "0",
      unsellable: "0",
      packSize: "1",
      moq: "0",
      incoming: [],
    });
  });

  it("S-3: filling in only sales 5, lead time 7 and stock on hand 20 recommends 15 units", () => {
    const result = validateReorderForm({
      ...DEFAULT_FORM_VALUES,
      dailySales: "5",
      leadTime: "7",
      stockOnHand: "20",
    });
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(calculateReorder(result.input).orderQuantity).toBe(15_000);
  });

  it("S-3: clearing a pre-filled field is an error, not a silent fallback to the default", () => {
    expect(errorsFor({ ...baseCase(), safetyStock: "" })).toEqual({
      safetyStock: "Safety stock is required.",
    });
  });
});

describe("S-10: be told when a figure cannot be right", () => {
  it.each(FIELDS)("S-10: an empty %s reads \"%s is required.\"", (field, label) => {
    expect(messageFor(field, "")).toBe(`${label} is required.`);
  });

  it("S-10: a field holding only spaces counts as empty", () => {
    expect(messageFor("dailySales", "   ")).toBe("Expected daily sales is required.");
  });

  it.each(["abc", "12abc", "1e3", "1,000", "--1", "."])(
    "S-10: %j in stock on hand reads \"Stock on hand must be a number.\"",
    (text) => {
      expect(messageFor("stockOnHand", text)).toBe("Stock on hand must be a number.");
    },
  );

  it.each(ZERO_OR_MORE_FIELDS)("S-10: a negative %s reads \"%s must be 0 or more.\"", (field, label) => {
    expect(messageFor(field, "-1")).toBe(`${label} must be 0 or more.`);
  });

  it.each(["-1", "0"])("S-10: pack size %s reads \"Pack size must be at least 1.\"", (text) => {
    expect(messageFor("packSize", text)).toBe("Pack size must be at least 1.");
  });

  it.each(WHOLE_FIELDS)("S-10: 2.5 in %s reads \"%s must be a whole number.\"", (field, label) => {
    expect(messageFor(field, "2.5")).toBe(`${label} must be a whole number.`);
  });

  it("S-10: more than 3 decimal places in expected daily sales is refused", () => {
    expect(messageFor("dailySales", "0.0001")).toBe(
      "Expected daily sales can have at most 3 decimal places.",
    );
  });

  it("S-10: stock on hand of exactly 1,000,000 is accepted", () => {
    expect(messageFor("stockOnHand", "1000000")).toBeUndefined();
  });

  it.each(UNIT_FIELDS)(
    "S-10: 1,000,001 in %s reads \"%s cannot be more than 1,000,000 units.\"",
    (field, label) => {
      expect(messageFor(field, "1000001")).toBe(`${label} cannot be more than 1,000,000 units.`);
    },
  );

  it("S-10: lead time of 365 days is accepted", () => {
    expect(messageFor("leadTime", "365")).toBeUndefined();
  });

  it.each([
    ["leadTime", "Lead time"],
    ["reviewPeriod", "Review period"],
  ] as const)("S-10: 366 in %s reads \"%s cannot be more than 365 days.\"", (field, label) => {
    expect(messageFor(field, "366")).toBe(`${label} cannot be more than 365 days.`);
  });

  it("S-10: expected daily sales of exactly 100,000 is accepted", () => {
    expect(messageFor("dailySales", "100000")).toBeUndefined();
  });

  it("S-10: expected daily sales of 100,000.001 is over the limit", () => {
    expect(messageFor("dailySales", "100000.001")).toBe(
      "Expected daily sales cannot be more than 100,000 units.",
    );
  });

  it("S-10: an incoming line with quantity 0 reads \"Quantity must be at least 1.\"", () => {
    const values = baseCase({ incoming: [{ ...PO_A, quantity: "0" }, PO_B, PO_C] });
    expect(validateReorderForm(values).success).toBe(false);
    expect(errorsFor(values)).toEqual({ "incoming.0.quantity": "Quantity must be at least 1." });
  });

  it.each([
    ["quantity", "-1", "Quantity must be at least 1."],
    ["quantity", "2.5", "Quantity must be a whole number."],
    ["quantity", "abc", "Quantity must be a number."],
    ["quantity", "1000001", "Quantity cannot be more than 1,000,000 units."],
    ["arrivesInDays", "-1", "Arrives in must be 0 or more."],
    ["arrivesInDays", "2.5", "Arrives in must be a whole number."],
    ["arrivesInDays", "366", "Arrives in cannot be more than 365 days."],
  ] as const)("S-10: an incoming line %s of %j reads %j", (field, text, message) => {
    const values = baseCase({ incoming: [{ ...PO_A, [field]: text }] });
    expect(errorsFor(values)).toEqual({ [`incoming.0.${field}`]: message });
  });
});

describe("S-10: how typed text is read", () => {
  it.each([
    ["dailySales", " 12 ", 12_000],
    ["dailySales", "0.07", 70],
    ["dailySales", ".5", 500],
    ["dailySales", "5.", 5_000],
    ["dailySales", "1.5000", 1_500], // trailing zeros do not change the value
    ["dailySales", "-0", 0],
    ["stockOnHand", "007", 7],
    ["stockOnHand", "5.0", 5],
  ] as const)("S-10: %s typed as %j is read exactly", (field, text, expected) => {
    const result = validateReorderForm(baseCase({ [field]: text }));
    expect(result.success).toBe(true);
    if (!result.success) return;
    const key = field === "dailySales" ? "dailySalesThousandths" : "stockOnHand";
    expect(result.input[key]).toBe(expected);
  });
});

describe("S-6: incomplete incoming lines", () => {
  it("S-6: an empty new line shows all three required messages and gives no result", () => {
    const values = baseCase({ incoming: [PO_A, PO_B, PO_C, EMPTY_LINE] });
    expect(validateReorderForm(values).success).toBe(false);
    expect(errorsFor(values)).toEqual({
      "incoming.3.quantity": "Quantity is required.",
      "incoming.3.status": "Status is required.",
      "incoming.3.arrivesInDays": "Arrives in is required.",
    });
  });

  it("S-6: a new line with only quantity 30 still needs status and arrival", () => {
    const values = baseCase({ incoming: [PO_A, PO_B, PO_C, { ...EMPTY_LINE, quantity: "30" }] });
    expect(errorsFor(values)).toEqual({
      "incoming.3.status": "Status is required.",
      "incoming.3.arrivesInDays": "Arrives in is required.",
    });
  });

  it("S-6: completing the new line clears its messages and gives a result of 60", () => {
    const completed = { id: "new", quantity: "30", status: "confirmed", arrivesInDays: "10" } as const;
    const result = validateReorderForm(baseCase({ incoming: [PO_A, PO_B, PO_C, completed] }));
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(calculateReorder(result.input).orderQuantity).toBe(60_000);
  });

  it("S-6: an empty incoming list is valid", () => {
    expect(validateReorderForm(baseCase({ incoming: [] })).success).toBe(true);
  });
});

describe("S-11: recover after a mistake", () => {
  it("S-11: lead time -5 reads \"Lead time must be 0 or more.\" and gives no result", () => {
    const values = baseCase({ leadTime: "-5" });
    expect(validateReorderForm(values).success).toBe(false);
    expect(errorsFor(values)).toEqual({ leadTime: "Lead time must be 0 or more." });
  });

  it("S-11: two bad fields show two messages, and each clears only when it is fixed", () => {
    expect(errorsFor(baseCase({ stockOnHand: "", packSize: "0" }))).toEqual({
      stockOnHand: "Stock on hand is required.",
      packSize: "Pack size must be at least 1.",
    });
    expect(errorsFor(baseCase({ packSize: "0" }))).toEqual({
      packSize: "Pack size must be at least 1.",
    });
    expect(validateReorderForm(baseCase()).success).toBe(true);
  });
});
