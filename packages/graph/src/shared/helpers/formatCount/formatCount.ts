/** Writes the numbers with the separators of the language of the texts, whatever the one of the browser */
const NUMBER_FORMAT = new Intl.NumberFormat("en");

/**
 * Writes a number with a separator between its thousands.
 * @param value The number.
 * @returns The number, such as `2,740`.
 */
export function formatNumber(value: number): string {
  return NUMBER_FORMAT.format(value);
}

/**
 * Writes a count with its noun.
 * @param count The number.
 * @param singular The noun for one.
 * @param plural The noun for any other number.
 * @returns The count and its noun, such as `1 file` or `2,740 files`.
 */
export function formatCount(
  count: number,
  singular: string,
  plural: string
): string {
  return `${formatNumber(count)} ${count === 1 ? singular : plural}`;
}
