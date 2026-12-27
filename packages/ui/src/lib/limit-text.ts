/** Digits beyond those of the format that a value may take. */
const MORE = 6;

/**
 * Writes a value so that it never reads as a limit that it hasn't reached: 99.995 % of a full 100 % is "99.995%", not
 * "100%". It takes as many digits more as that needs. A value right on a limit, and any other, stays as the format
 * writes it.
 */
export function limitText(
  value: number,
  limits: readonly (number | null | undefined)[],
  number: Intl.NumberFormat,
): string {
  const own = value || 0; // Never "-0".
  const near = limits.filter(
    (limit): limit is number =>
      typeof limit === "number" &&
      Math.abs(limit - own) > Math.max(Math.abs(limit), Math.abs(own)) * 1e-9,
  );
  const text = number.format(own);
  const { locale, ...options } = number.resolvedOptions();
  const digits = options.maximumFractionDigits;
  const significant = options.maximumSignificantDigits;
  let format = number;
  for (let more = 0; more <= MORE; more++) {
    if (more > 0) {
      format = new Intl.NumberFormat(locale, {
        ...options,
        ...(digits === undefined ? {} : { maximumFractionDigits: Math.min(20, digits + more) }),
        ...(significant === undefined
          ? {}
          : { maximumSignificantDigits: Math.min(21, significant + more) }),
      } as Intl.NumberFormatOptions);
    }
    const written = format.format(own);
    if (near.every((limit) => format.format(own < 0 && limit === 0 ? -0 : limit) !== written))
      return written;
  }
  return text;
}
