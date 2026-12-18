/** Number and percentage writers for one language: the decimal sign follows the interface. */
export function formatter(locale: string) {
  const num = (value: number, digits = 2) =>
    new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
  return { num, pct: (share: number, digits = 1) => `${num(100 * share, digits)}%` };
}
