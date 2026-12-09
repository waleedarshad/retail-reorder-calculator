/**
 * Exact quantities for the reorder engine.
 *
 * Every stock quantity is held as a whole number of thousandths of a unit
 * ("thousandths"). Expected daily sales have at most 3 decimal places (A4) and
 * every other input is a whole number, so every figure the engine produces is
 * a whole number of thousandths. Whole-number arithmetic on a JavaScript
 * number is exact up to Number.MAX_SAFE_INTEGER (about 9 x 10^15); the input
 * limits in D6 keep the largest figure near 7.4 x 10^10, far inside that range.
 *
 * This is what makes 0.07 x 100 come out as exactly 7 (S-12): 0.07 is stored
 * as 70, and 70 x 100 = 7000 thousandths = 7 units.
 */

/** A quantity of stock in whole thousandths of a unit: 1 unit = 1000. */
export type Thousandths = number;

const PER_UNIT = 1000;

/** Plain decimal text with at most 3 decimal places: "12", "0.5", ".5", "5.". */
const PLAIN_DECIMAL = /^(?:(\d+)\.?(\d{0,3})|\.(\d{1,3}))$/;

/**
 * Throws unless the value is a whole number inside the range where arithmetic
 * is exact. The engine calls this on every figure it returns, so a value too
 * large for exact maths fails loudly instead of giving a slightly wrong answer.
 */
export function assertExact(value: number, label: string): number {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`${label} (${value}) is outside the range where arithmetic is exact.`);
  }
  return value;
}

/**
 * Reads decimal text into thousandths without ever making a float of the
 * decimal: the digits are split at the point and the fraction is padded to
 * 3 digits, so "0.07" becomes 0 and "070", which is 70.
 *
 * Expects text that has already been trimmed and validated by the input
 * schema. Anything else, such as "1e3", "1,000", "-1" or "0.0001", throws.
 */
export function decimalTextToThousandths(text: string): Thousandths {
  const match = PLAIN_DECIMAL.exec(text);
  if (!match) {
    throw new RangeError(`"${text}" is not a plain decimal with at most 3 decimal places.`);
  }
  const whole = match[1] ?? "0";
  const fraction = (match[2] ?? match[3] ?? "").padEnd(3, "0");
  return assertExact(Number(whole) * PER_UNIT + Number(fraction), "Decimal");
}

/** Converts a whole number of units (which may be negative) to thousandths. */
export function unitsToThousandths(units: number): Thousandths {
  if (!Number.isInteger(units)) {
    throw new RangeError(`${units} is not a whole number of units.`);
  }
  return assertExact(units * PER_UNIT, "Units");
}

/**
 * Rounds a positive need up to the next whole number of packs. It uses the
 * remainder, not Math.ceil on a fraction: for whole numbers `%` is exact and
 * (need - remainder) divides evenly, so no step can be off by a rounding error.
 */
export function roundUpToPacks(
  need: Thousandths,
  packSize: number,
): { packs: number; orderQuantity: Thousandths } {
  const packThousandths = unitsToThousandths(packSize);
  const remainder = need % packThousandths;
  const packs = (need - remainder) / packThousandths + (remainder > 0 ? 1 : 0);
  return {
    packs: assertExact(packs, "Packs"),
    orderQuantity: assertExact(packs * packThousandths, "Order quantity"),
  };
}

const wholeUnits = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/**
 * Shows a quantity with thousands separators and up to 3 decimal places,
 * dropping trailing zeros (A3): 500 -> "0.5", 12000 -> "12", 1 -> "0.001".
 * The whole and fractional parts are taken with whole-number maths, so nothing
 * is rounded and there is never scientific notation. The sign is handled on
 * its own so that -0.5 does not lose its minus sign.
 */
export function formatThousandths(value: Thousandths): string {
  assertExact(value, "Displayed figure");
  const sign = value < 0 ? "-" : "";
  const magnitude = Math.abs(value);
  const remainder = magnitude % PER_UNIT;
  const whole = wholeUnits.format((magnitude - remainder) / PER_UNIT);
  const fraction = String(remainder).padStart(3, "0").replace(/0+$/, "");
  return `${sign}${whole}${fraction ? `.${fraction}` : ""}`;
}
