/**
 * The reorder calculation (product spec, Section 7). Pure TypeScript with no
 * UI imports: the page calls this and only shows what it returns.
 *
 * Input is already validated and typed by the input schema, so this module
 * does no validation. Every stock figure in the result is in whole thousandths
 * of a unit (see quantity.ts), which keeps the arithmetic exact.
 */
import { assertExact, roundUpToPacks, unitsToThousandths, type Thousandths } from "./quantity";

export type IncomingLine = {
  id: string;
  /** Whole units, 1 or more. */
  quantity: number;
  status: "confirmed" | "draft";
  /** Whole days from today, 0 or more (D5). */
  arrivesInDays: number;
};

export type ReorderInput = {
  /** Expected daily sales in thousandths of a unit: 0.07 per day is 70. */
  dailySalesThousandths: Thousandths;
  leadTimeDays: number;
  reviewPeriodDays: number;
  /** The remaining quantities are whole units. */
  safetyStock: number;
  stockOnHand: number;
  reserved: number;
  unsellable: number;
  packSize: number;
  moq: number;
  incoming: IncomingLine[];
};

/** Why a line is left out. A draft that is also late gives "draft" (A5). */
export type LineResult =
  | { id: string; counted: true }
  | { id: string; counted: false; reason: "draft" | "late" };

export type ReorderResult = {
  protectionPeriodDays: number;
  expectedSales: Thousandths;
  targetStock: Thousandths;
  /** Can be negative when reserved + unsellable is more than on hand (D2). */
  availableStock: Thousandths;
  incomingCounted: Thousandths;
  inventoryPosition: Thousandths;
  /** Target minus inventory position, before the MOQ and pack size are applied. */
  shortfall: Thousandths;
  orderNeeded: boolean;
  /** How far above the target we are. 0 when an order is needed. */
  surplus: Thousandths;
  orderQuantity: Thousandths;
  packs: number;
  lines: LineResult[];
};

/** Section 6.2: a line counts only if it is confirmed and arrives in time. */
function classifyLine(line: IncomingLine, protectionPeriodDays: number): LineResult {
  if (line.status === "draft") return { id: line.id, counted: false, reason: "draft" };
  if (line.arrivesInDays > protectionPeriodDays) {
    return { id: line.id, counted: false, reason: "late" };
  }
  return { id: line.id, counted: true };
}

export function calculateReorder(input: ReorderInput): ReorderResult {
  // Steps 1 to 3: what we need by the end of the protection period.
  const protectionPeriodDays = input.leadTimeDays + input.reviewPeriodDays;
  const expectedSales = assertExact(
    input.dailySalesThousandths * protectionPeriodDays,
    "Expected sales",
  );
  const targetStock = assertExact(
    expectedSales + unitsToThousandths(input.safetyStock),
    "Target stock level",
  );

  // Step 4: available stock, used as entered even when negative (D2).
  const availableStock = unitsToThousandths(
    input.stockOnHand - input.reserved - input.unsellable,
  );

  // Step 5: incoming stock that counts.
  const lines = input.incoming.map((line) => classifyLine(line, protectionPeriodDays));
  const countedUnits = input.incoming.reduce(
    (sum, line, i) => (lines[i].counted ? sum + line.quantity : sum),
    0,
  );
  const incomingCounted = unitsToThousandths(countedUnits);

  // Steps 6 and 7: inventory position and shortfall.
  const inventoryPosition = assertExact(availableStock + incomingCounted, "Inventory position");
  const shortfall = assertExact(targetStock - inventoryPosition, "Shortfall");

  // Step 8: nothing to order. The MOQ applies only when something is ordered.
  if (shortfall <= 0) {
    return {
      protectionPeriodDays,
      expectedSales,
      targetStock,
      availableStock,
      incomingCounted,
      inventoryPosition,
      shortfall,
      orderNeeded: false,
      surplus: -shortfall || 0, // avoid -0 when the shortfall is exactly 0
      orderQuantity: 0,
      packs: 0,
      lines,
    };
  }

  // Step 9: raise to the MOQ, then round up to whole packs (D4).
  const need = Math.max(shortfall, unitsToThousandths(input.moq));
  const { packs, orderQuantity } = roundUpToPacks(need, input.packSize);

  return {
    protectionPeriodDays,
    expectedSales,
    targetStock,
    availableStock,
    incomingCounted,
    inventoryPosition,
    shortfall,
    orderNeeded: true,
    surplus: 0,
    orderQuantity,
    packs,
    lines,
  };
}
