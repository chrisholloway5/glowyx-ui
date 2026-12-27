/** The record as text. A circle or a huge number must not stop the copy. */
export function written(raw: unknown): string {
  const seen = new WeakSet<object>();
  try {
    return (
      JSON.stringify(
        raw,
        (_, value: unknown) => {
          if (typeof value === "bigint") return value.toString();
          if (value !== null && typeof value === "object") {
            if (seen.has(value)) return "[circle]";
            seen.add(value);
          }
          return value;
        },
        2,
      ) ?? String(raw)
    );
  } catch {
    return String(raw);
  }
}
