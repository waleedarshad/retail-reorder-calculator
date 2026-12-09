/**
 * The one input schema (product spec Section 8, story S-10). It takes exactly
 * what the user typed, as text, and either turns it into the engine's typed
 * input or returns one message per bad field. The UI shows these messages and
 * contains no validation rules of its own.
 *
 * Each field is checked in this order, and only the first problem is shown:
 * required, a number, the minimum, whole number or decimal places, the upper
 * limit (D6). Numbers are read from their digits, never through a float, so
 * the limit checks and the daily sales value are exact.
 */
import { z } from "zod";
import type { ReorderInput } from "./engine";
import { decimalTextToThousandths, formatThousandths, unitsToThousandths } from "./quantity";

export type IncomingLineFormValues = {
  id: string;
  quantity: string;
  status: "" | "confirmed" | "draft";
  arrivesInDays: string;
};

export type ReorderFormValues = {
  dailySales: string;
  leadTime: string;
  reviewPeriod: string;
  safetyStock: string;
  stockOnHand: string;
  reserved: string;
  unsellable: string;
  packSize: string;
  moq: string;
  incoming: IncomingLineFormValues[];
};

/**
 * A fresh page (A2): six fields start with visible defaults, and expected
 * daily sales, lead time and stock on hand start empty.
 */
export const DEFAULT_FORM_VALUES: ReorderFormValues = {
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
};

/**
 * The label of each field. The page shows these and every message uses them,
 * so a field's label and its messages always match.
 */
export const FIELD_LABELS = {
  dailySales: "Expected daily sales",
  leadTime: "Lead time",
  reviewPeriod: "Review period",
  safetyStock: "Safety stock",
  stockOnHand: "Stock on hand",
  reserved: "Reserved",
  unsellable: "Unsellable",
  packSize: "Pack size",
  moq: "Minimum order quantity",
} as const satisfies Record<Exclude<keyof ReorderFormValues, "incoming">, string>;

export const LINE_FIELD_LABELS = {
  quantity: "Quantity",
  status: "Status",
  arrivesInDays: "Arrives in",
} as const satisfies Record<Exclude<keyof IncomingLineFormValues, "id">, string>;

/** D6 upper limits. */
const MAX_UNITS = 1_000_000;
const MAX_DAYS = 365;
const MAX_DAILY_SALES = 100_000;

type NumberRule = {
  label: string;
  /** "whole" fields give whole units or days; "decimal" gives thousandths. */
  kind: "whole" | "decimal";
  min: 0 | 1;
  max: number;
  maxUnit: "units" | "days";
};

/** An optional minus sign, digits, and an optional point with more digits. */
const NUMBER_TEXT = /^(-?)(\d*)(?:\.(\d*))?$/;

/** Longer than this, a whole part is certainly over every limit. */
const MAX_WHOLE_DIGITS = 15;

type ReadResult = { ok: true; value: number } | { ok: false; message: string };

/** Applies one field's rules to its text, in the order listed at the top. */
function readNumber(raw: string, rule: NumberRule): ReadResult {
  const { label } = rule;
  const fail = (message: string): ReadResult => ({ ok: false, message });
  const text = raw.trim();

  if (text === "") return fail(`${label} is required.`);

  const match = NUMBER_TEXT.exec(text);
  if (!match || !/\d/.test(text)) return fail(`${label} must be a number.`);

  // Leading zeros of the whole part and trailing zeros of the fraction do not
  // change the value, so "007" is 7 and "1.5000" is 1.5.
  const wholeDigits = match[2].replace(/^0+/, "");
  const fractionDigits = (match[3] ?? "").replace(/0+$/, "");
  const isZero = wholeDigits === "" && fractionDigits === "";
  const isNegative = match[1] === "-" && !isZero;

  if (rule.min === 0 && isNegative) return fail(`${label} must be 0 or more.`);
  if (rule.min === 1 && (isNegative || wholeDigits === "")) {
    return fail(`${label} must be at least 1.`);
  }

  if (rule.kind === "whole" && fractionDigits !== "") {
    return fail(`${label} must be a whole number.`);
  }
  if (rule.kind === "decimal" && fractionDigits.length > 3) {
    return fail(`${label} can have at most 3 decimal places.`);
  }

  const overLimit = fail(
    `${label} cannot be more than ${formatThousandths(unitsToThousandths(rule.max))} ${rule.maxUnit}.`,
  );
  if (wholeDigits.length > MAX_WHOLE_DIGITS) return overLimit;

  if (rule.kind === "whole") {
    const value = Number(wholeDigits || "0");
    return value > rule.max ? overLimit : { ok: true, value };
  }
  const value = decimalTextToThousandths(`${wholeDigits || "0"}.${fractionDigits}`);
  return value > unitsToThousandths(rule.max) ? overLimit : { ok: true, value };
}

/** A text field that becomes a number, or reports its first problem. */
function numberField(rule: NumberRule) {
  return z.string().transform((text, ctx) => {
    const result = readNumber(text, rule);
    if (result.ok) return result.value;
    ctx.addIssue({ code: "custom", message: result.message });
    return z.NEVER;
  });
}

const units = (label: string, min: 0 | 1 = 0) =>
  numberField({ label, kind: "whole", min, max: MAX_UNITS, maxUnit: "units" });
const days = (label: string) =>
  numberField({ label, kind: "whole", min: 0, max: MAX_DAYS, maxUnit: "days" });

const statusField = z.string().transform((status, ctx) => {
  if (status === "confirmed" || status === "draft") return status;
  ctx.addIssue({ code: "custom", message: `${LINE_FIELD_LABELS.status} is required.` });
  return z.NEVER;
});

const incomingLineSchema = z.object({
  id: z.string(),
  quantity: units(LINE_FIELD_LABELS.quantity, 1),
  status: statusField,
  arrivesInDays: days(LINE_FIELD_LABELS.arrivesInDays),
});

export const reorderFormSchema = z
  .object({
    dailySales: numberField({
      label: FIELD_LABELS.dailySales,
      kind: "decimal",
      min: 0,
      max: MAX_DAILY_SALES,
      maxUnit: "units",
    }),
    leadTime: days(FIELD_LABELS.leadTime),
    reviewPeriod: days(FIELD_LABELS.reviewPeriod),
    safetyStock: units(FIELD_LABELS.safetyStock),
    stockOnHand: units(FIELD_LABELS.stockOnHand),
    reserved: units(FIELD_LABELS.reserved),
    unsellable: units(FIELD_LABELS.unsellable),
    packSize: units(FIELD_LABELS.packSize, 1),
    moq: units(FIELD_LABELS.moq),
    incoming: z.array(incomingLineSchema),
  })
  .transform(
    (v): ReorderInput => ({
      dailySalesThousandths: v.dailySales,
      leadTimeDays: v.leadTime,
      reviewPeriodDays: v.reviewPeriod,
      safetyStock: v.safetyStock,
      stockOnHand: v.stockOnHand,
      reserved: v.reserved,
      unsellable: v.unsellable,
      packSize: v.packSize,
      moq: v.moq,
      incoming: v.incoming,
    }),
  );

/**
 * Field messages keyed by the field's path, such as "stockOnHand" or
 * "incoming.3.quantity" for the fourth incoming line.
 */
export type FieldErrors = Record<string, string>;

export type ValidationResult =
  | { success: true; input: ReorderInput }
  | { success: false; errors: FieldErrors };

export function validateReorderForm(values: ReorderFormValues): ValidationResult {
  const parsed = reorderFormSchema.safeParse(values);
  if (parsed.success) return { success: true, input: parsed.data };

  const errors: FieldErrors = {};
  for (const issue of parsed.error.issues) {
    const path = issue.path.join(".");
    errors[path] ??= issue.message;
  }
  return { success: false, errors };
}
