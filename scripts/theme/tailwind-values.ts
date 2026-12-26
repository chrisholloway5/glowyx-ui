/** Tailwind's own scale in plain CSS, as far as the defaults of our variables use it. */
const steps = {
  text: { xs: 0.75, sm: 0.875, base: 1, lg: 1.125, xl: 1.25 },
  container: { sm: 24, lg: 32, "3xl": 48 },
  weight: { medium: 500, semibold: 600 },
} as const;

/** As the core's `utilities` say. */
const corners: Record<string, string> = {
  sm: "calc(var(--radius) * 0.75)",
  md: "calc(var(--radius) * 0.875)",
  lg: "var(--radius)",
  xl: "calc(var(--radius) * 1.25)",
  // The core has none for these: they are Tailwind's own.
  "2xl": "1rem",
  "3xl": "1.5rem",
};

const of = (scale: Record<string, number>, name: string, unit: string, whole: string) => {
  const value = scale[name];
  return value === undefined ? whole : `${value}${unit}`;
};

/**
 * `--spacing(4)` is 1rem, and `--theme(--text-sm)` is 0.875rem. A shadow says its value itself, behind the
 * comma. What isn't known stays as it stands.
 */
export const resolveTailwind = (value: string) =>
  value
    .replace(/--spacing\(([\d.]+)\)/g, (_, steps: string) => `${Number(steps) / 4}rem`)
    .replace(/--theme\(--radius-(\w+)\)/g, (whole, name: string) => corners[name] ?? whole)
    .replace(/--theme\(--text-(\w+)\)/g, (whole, name) => of(steps.text, name, "rem", whole))
    .replace(/--theme\(--container-(\w+)\)/g, (whole, name) =>
      of(steps.container, name, "rem", whole),
    )
    .replace(/--theme\(--font-weight-(\w+)\)/g, (whole, name) => of(steps.weight, name, "", whole))
    .replace(/--theme\(--shadow-\w+, ?((?:[^()]|\([^()]*\))*)\)/g, "$1")
    .replace(/--theme\(--color-([a-z-]+)\)/g, "var(--$1)")
    .replace(
      /--theme\(--color-([a-z-]+)\/(\d+%)\)/g,
      "color-mix(in oklab, var(--$1) $2, transparent)",
    );
