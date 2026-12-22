import { STATE_TEXT } from "@boundaries/ui-kit";
import type { StateTone } from "@boundaries/ui-kit";

/**
 * Chooses the color of a figure. A zero has nothing to call the attention to, whatever it counts.
 * @param value The number.
 * @param tone The tone of what it counts, when it has one.
 * @returns The color of the tone, or `undefined` for the one of the text around it.
 */
export function getFigureColor(
  value: number,
  tone: StateTone | undefined
): string | undefined {
  return tone !== undefined && value > 0 ? STATE_TEXT[tone] : undefined;
}
