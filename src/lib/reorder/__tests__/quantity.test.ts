import { describe, expect, it } from "vitest";
import {
  decimalTextToThousandths,
  formatThousandths,
  roundUpToPacks,
  unitsToThousandths,
} from "../quantity";

// Every stock quantity is held as a whole number of thousandths of a unit,
// so 0.07 units is stored as exactly 70 and no float ever stands for it.

describe("reading a decimal from text", () => {
  it.each([
    ["0.07", 70],
    ["1.005", 1005], // 1.005 * 1000 in floats is 1004.9999999999999
    ["0.001", 1],
    ["12", 12_000],
    [".5", 500],
    ["5.", 5_000],
    ["0", 0],
    ["100000", 100_000_000],
  ])("S-12: %s units is exactly %i thousandths", (text, expected) => {
    expect(decimalTextToThousandths(text)).toBe(expected);
  });

  it.each(["0.0001", "1e3", "1,000", "-1", "", ".", "abc", " 1"])(
    "A4: refuses %j, which is not a plain decimal with up to 3 places",
    (text) => {
      expect(() => decimalTextToThousandths(text)).toThrow();
    },
  );
});

describe("converting whole units", () => {
  it("S-12: 80 units is 80,000 thousandths", () => {
    expect(unitsToThousandths(80)).toBe(80_000);
  });

  it("S-4: negative whole units are allowed (available stock can be negative)", () => {
    expect(unitsToThousandths(-3)).toBe(-3_000);
  });

  it("A4: refuses a value that is not a whole number of units", () => {
    expect(() => unitsToThousandths(2.5)).toThrow();
  });
});

describe("rounding up to whole packs", () => {
  it.each([
    // [need in thousandths, pack size, packs, order in thousandths]
    [69_000, 12, 6, 72_000], // S-7: 69 rounds up to 72, not down to 60
    [72_000, 12, 6, 72_000], // already a whole number of packs
    [48_000, 12, 4, 48_000], // S-7: MOQ 48 is already 4 cartons
    [7_000, 1, 7, 7_000], // S-12: 0.07 x 100 = 7 gives 7, not 8
    [10, 1, 1, 1_000], // S-12: a gap of 0.01 orders 1 unit
    [1, 1, 1, 1_000], // S-12: a gap of 0.001 orders 1 unit
    [74_000_000_000, 1, 74_000_000, 74_000_000_000], // S-12: largest case
  ])(
    "S-7: a need of %i thousandths with pack size %i is %i packs (%i thousandths)",
    (need, packSize, packs, order) => {
      expect(roundUpToPacks(need, packSize)).toEqual({
        packs,
        orderQuantity: order,
      });
    },
  );
});

describe("showing a figure", () => {
  it.each([
    [500, "0.5"],
    [12_000, "12"],
    [1, "0.001"],
    [10, "0.01"],
    [0, "0"],
    [-3_000, "-3"],
    [-500, "-0.5"],
    [1_234_567, "1,234.567"],
    [1_000_000_000, "1,000,000"],
    [74_000_000_000, "74,000,000"],
  ])(
    "A3/S-12: %i thousandths is shown as %s, with no trailing zeros, rounding or scientific notation",
    (thousandths, shown) => {
      expect(formatThousandths(thousandths)).toBe(shown);
    },
  );
});
