/** A multiplier that is safe to divide by: anything but a positive, finite number counts as 1. */
export function multiplier(value: number | undefined): number {
  return value !== undefined && value > 0 && Number.isFinite(value) ? value : 1;
}

/** A number held between two ends. `NaN` counts as `fallback`, the prop's default. */
export function within(value: number, low: number, high: number, fallback: number): number {
  return Number.isNaN(value) ? fallback : Math.min(high, Math.max(low, value));
}

/** Seconds that are safe to calculate with. Negative, infinite or not a number counts as 0. */
export function safeSeconds(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

/** Seconds as CSS writes them. */
export function seconds(value: number): string {
  return `${Number(safeSeconds(value).toFixed(4))}s`;
}
