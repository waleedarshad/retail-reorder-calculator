/**
 * The words shown with a result: the headline, the plain-language explanation
 * (S-8, S-12), the incoming line labels (S-5) and the out-of-balance warning
 * (S-4). Pure functions of the engine's input and result: no maths beyond
 * comparing figures the engine already worked out, and every figure goes
 * through formatThousandths so it is shown exactly (A3).
 */
import type { IncomingLine, LineResult, ReorderInput, ReorderResult } from "./engine";
import { formatThousandths, unitsToThousandths, type Thousandths } from "./quantity";

/** A whole count, such as days or cartons, with thousands separators. */
const count = (n: number) => formatThousandths(unitsToThousandths(n));

/** "1 unit", "0.001 units", "72 units". */
const unitsText = (value: Thousandths) =>
  value === unitsToThousandths(1) ? "1 unit" : `${formatThousandths(value)} units`;

const daysText = (days: number) => (days === 1 ? "1 day" : `${count(days)} days`);

const cartonsText = (packs: number, packSize: number) =>
  `${count(packs)} ${packs === 1 ? "carton" : "cartons"} of ${count(packSize)}`;

/** "72 units (6 cartons of 12)", "15 units" or "0 units". */
function orderText(input: ReorderInput, result: ReorderResult): string {
  const cartons =
    result.orderNeeded && input.packSize > 1
      ? ` (${cartonsText(result.packs, input.packSize)})`
      : "";
  return `${unitsText(result.orderQuantity)}${cartons}`;
}

/** S-1, S-2: "Recommended order: 72 units (6 cartons of 12)" or "No order needed". */
export function orderHeadline(input: ReorderInput, result: ReorderResult): string {
  if (!result.orderNeeded) return "No order needed";
  return `Recommended order: ${orderText(input, result)}`;
}

export type WorkingStep = { label: string; value: string };

/**
 * S-8: the steps of Section 7 in order, with their figures. When no order is
 * needed the shortfall step shows the surplus instead (S-2).
 */
export function workingSteps(input: ReorderInput, result: ReorderResult): WorkingStep[] {
  const shortfallStep = result.orderNeeded
    ? { label: "Shortfall", value: formatThousandths(result.shortfall) }
    : { label: "Surplus", value: formatThousandths(result.surplus) };
  return [
    { label: "Protection period", value: daysText(result.protectionPeriodDays) },
    {
      label: "Expected sales over the protection period",
      value: formatThousandths(result.expectedSales),
    },
    { label: "Target stock level", value: formatThousandths(result.targetStock) },
    { label: "Available stock", value: formatThousandths(result.availableStock) },
    { label: "Incoming stock counted", value: formatThousandths(result.incomingCounted) },
    { label: "Inventory position", value: formatThousandths(result.inventoryPosition) },
    shortfallStep,
    { label: "Recommended order", value: orderText(input, result) },
  ];
}

/** S-8, S-12: how the recommended quantity was reached, in plain language. */
export function explanation(input: ReorderInput, result: ReorderResult): string {
  const safetyStock =
    input.safetyStock > 0 ? ` plus your safety stock of ${count(input.safetyStock)}` : "";
  const need =
    `You need ${formatThousandths(result.targetStock)} units to cover the next ` +
    `${daysText(result.protectionPeriodDays)}${safetyStock}.`;
  const have =
    `You have ${formatThousandths(result.availableStock)} available and ` +
    `${formatThousandths(result.incomingCounted)} confirmed on the way in time`;

  if (!result.orderNeeded) {
    const position =
      result.surplus > 0
        ? `which is ${formatThousandths(result.surplus)} more than you need`
        : "which is exactly what you need";
    return `${need} ${have}, ${position}. No order needed.`;
  }

  const gap = `${need} ${have}, leaving a gap of ${formatThousandths(result.shortfall)}.`;
  const order = formatThousandths(result.orderQuantity);
  const moq = unitsToThousandths(input.moq);
  const roundedToCartons = `Rounded up to full cartons of ${count(input.packSize)}: order ${order}.`;

  // Step 9.1: the gap is below the supplier minimum, so it is raised to it.
  if (moq > result.shortfall) {
    const raised = `The supplier minimum is ${count(input.moq)}, so the gap is raised to ${count(input.moq)}`;
    return result.orderQuantity === moq
      ? `${gap} ${raised}: order ${order}.`
      : `${gap} ${raised}. ${roundedToCartons}`;
  }

  // Step 9.2: the gap is already a whole number of packs, so nothing is rounded.
  if (result.orderQuantity === result.shortfall) {
    return input.packSize > 1
      ? `${gap} That is ${count(result.packs)} full ${result.packs === 1 ? "carton" : "cartons"} of ${count(input.packSize)}: order ${order}.`
      : `${gap} Order ${order}.`;
  }

  return input.packSize > 1
    ? `${gap} ${roundedToCartons}`
    : `${gap} Orders are in whole units, so the gap is rounded up: order ${order}.`;
}

/** S-5: "Counted", or "Not counted: " and the reason (A5: draft wins). */
export function lineLabel(line: IncomingLine, lineResult: LineResult, result: ReorderResult): string {
  if (lineResult.counted) return "Counted";
  if (lineResult.reason === "draft") {
    return "Not counted: draft order, not confirmed with the supplier";
  }
  return (
    `Not counted: arrives in ${daysText(line.arrivesInDays)}, ` +
    `after the ${count(result.protectionPeriodDays)}-day protection period`
  );
}

/**
 * S-4: shown when reserved + unsellable is more than stock on hand (D2).
 * It says the figures do not balance, never why: the app cannot know the cause.
 */
export function balanceWarning(result: ReorderResult): string | null {
  if (result.availableStock >= 0) return null;
  return (
    `Reserved and unsellable stock add up to ${unitsText(-result.availableStock)} more than stock on hand. ` +
    "These figures do not balance, so please check them. " +
    `Available stock is shown as ${formatThousandths(result.availableStock)} and is used as entered.`
  );
}
