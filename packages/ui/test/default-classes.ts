/**
 * The classes of an element, or of a string of them, as they are while none of our variables is set, in
 * their short names: `h-(--glowyx-control-md,--spacing(10))` is "h-10". What only a variable brings is
 * left out. So a test says what a piece looks like by itself, and holds the defaults to it.
 */
export function defaultClasses(of: Element | string | null | undefined): string[] {
  const classes = typeof of === "string" ? of : (of?.getAttribute("class") ?? "");
  return classes
    .split(/\s+/)
    .map((name) => shortName(settled(name)))
    .filter((name) => name !== "" && !name.includes("revert-layer"));
}

/** The shadow in a caller's colour, such as `shadow-red-500`, which can't be seen without one. */
const UNSEEN = "0_1px_2px_0_var(--tw-shadow-color,#0000),";

/** Without our variables: `var(--glowyx-line,1px)` is `1px`. */
function settled(name: string): string {
  const [read] = /var\(--glowyx-[\w-]+,/.exec(name) ?? [];
  if (!read) return name.replace(UNSEEN, "");
  const start = name.indexOf(read);
  const from = start + read.length;
  let depth = 1;
  let end = from;
  while (end < name.length && depth > 0) {
    if (name[end] === "(") depth++;
    if (name[end] === ")") depth--;
    end++;
  }
  return settled(name.slice(0, start) + name.slice(from, end - 1) + name.slice(end));
}

function shortName(name: string): string {
  const [, utility, read, slash = ""] =
    /^(.*-)\((?:[a-z]+:)?--glowyx-[\w-]+,(.*)\)(\/(?:\[.*\]|\d+))?$/.exec(name) ??
    /^(.*ring-offset-)\[length:(.*)\]$/.exec(name) ??
    [];
  if (!utility || read === undefined) return name;
  // Of two steps the one that counts, as in a small table's `min(--spacing(3),--spacing(2))`.
  const value = read.replace(
    /^(min|max)\(--spacing\(([\d.]+)\),--spacing\(([\d.]+)\)\)$/,
    (_, which: "min" | "max", one, two) => `--spacing(${Math[which](Number(one), Number(two))})`,
  );
  const scale =
    /^--spacing\((.*)\)$/.exec(value) ??
    /^--theme\(--(?:radius|text|container|font-weight|color)-([\w-]+)\)$/.exec(value);
  // `text-sm` brings its line with it.
  const end = slash.startsWith("/[var(--tw-leading,") ? "" : slash;
  if (scale) return `${utility}${scale[1]}${end}`;
  if (value === "calc(infinity*1px)") return `${utility}full`;
  if (value === "1px")
    return /border(?:-\w)?-$/.test(utility) ? utility.slice(0, -1) : `${utility}px`;
  if (value === "2px" && /(?:stroke|border|ring|offset)-$/.test(utility)) return `${utility}2`;
  if (/cursor-$/.test(utility)) return utility + value;
  if (/scale-$/.test(utility)) return `${utility}${Math.round(Number(value) * 100)}`;
  return `${utility}[${value}]${end}`;
}
