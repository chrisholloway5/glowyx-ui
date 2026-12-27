import type { TextStyle } from "./type-scale.js";

/**
 * The classes that Heading, Text, Link, List and Blockquote share for what words look like. Whole
 * classes in tables, never put together from pieces: Tailwind only finds what stands in a source as it is.
 */

/** What a text looks like. What is left out adds no class, so the text keeps what is around it. */
export interface TextLook {
  /** A text style: its size with the line height, letter spacing and weight that belong to it. */
  size?: TextStyle | undefined;
  /** Instead of the weight that belongs to `size`. */
  weight?: "normal" | "medium" | "semibold" | "bold" | undefined;
  /** The colour. `inherit` takes the one around it. */
  tone?: "default" | "muted" | "primary" | "success" | "warning" | "error" | "inherit" | undefined;
  align?: "start" | "center" | "end" | undefined;
  /** Where lines break: `balance` makes them equally long, `pretty` leaves no word alone on the last. */
  wrap?: "wrap" | "balance" | "pretty" | "nowrap" | undefined;
  /** Figures: `tabular` for columns, all of one width. A font without a kind keeps its own. */
  numbers?: "normal" | "tabular" | "oldstyle" | undefined;
  /** Takes the empty space above the capitals and below the base line away, where the browser can. */
  trim?: boolean | undefined;
  /** Cuts the text after so many lines. Over 6 it needs `textLines` in the element's `style` as well. */
  lines?: number | undefined;
}

type Table<Key extends keyof TextLook> = Readonly<
  Record<Extract<NonNullable<TextLook[Key]>, string>, string>
>;

/**
 * Size, line height and spacing, then the weight, which `weight` replaces. Each reads the variable that a
 * type scale sets, and then the standard scale's value, in which a theme can change the largest size by its
 * own ladder (--glowyx-size-lg and so on). The two factors are a reader's and a theme's; however small they
 * are, nothing goes under 12px. Code has none: its size is a part of the text around it, which has them.
 * `length:` and `number:` tell Tailwind and `cn` what stands behind the variable, so that a caller's text-lg
 * replaces the size and text-red-600 doesn't.
 */
const sizes: Readonly<Record<TextStyle, readonly [text: string, weight: string]>> = {
  "display-lg": [
    "text-[length:max(0.75rem,var(--glowyx-text-display-lg-size,clamp(2.3125rem,2.3125rem_+_4.8cqi_-_15.36px,var(--glowyx-size-7xl,3.75rem)))*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))] leading-[calc(var(--glowyx-text-display-lg-line,1.05)+var(--glowyx-text-leading-extra,var(--glowyx-script-room,0)))] tracking-[calc(var(--glowyx-text-display-lg-spacing,-0.025em)*var(--glowyx-text-tracking,1))]",
    "font-[number:var(--glowyx-heading-weight,var(--glowyx-text-display-lg-weight,650))]",
  ],
  "display-md": [
    "text-[length:max(0.75rem,var(--glowyx-text-display-md-size,clamp(2rem,2rem_+_3.34cqi_-_10.688px,var(--glowyx-size-6xl,3rem)))*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))] leading-[calc(var(--glowyx-text-display-md-line,1.08)+var(--glowyx-text-leading-extra,var(--glowyx-script-room,0)))] tracking-[calc(var(--glowyx-text-display-md-spacing,-0.022em)*var(--glowyx-text-tracking,1))]",
    "font-[number:var(--glowyx-heading-weight,var(--glowyx-text-display-md-weight,650))]",
  ],
  "display-sm": [
    "text-[length:max(0.75rem,var(--glowyx-text-display-sm-size,clamp(1.75rem,1.75rem_+_1.67cqi_-_5.344px,var(--glowyx-size-5xl,2.25rem)))*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))] leading-[calc(var(--glowyx-text-display-sm-line,1.12)+var(--glowyx-text-leading-extra,var(--glowyx-script-room,0)))] tracking-[calc(var(--glowyx-text-display-sm-spacing,-0.02em)*var(--glowyx-text-tracking,1))]",
    "font-[number:var(--glowyx-heading-weight,var(--glowyx-text-display-sm-weight,650))]",
  ],
  "title-xl": [
    "text-[length:max(0.75rem,var(--glowyx-text-title-xl-size,clamp(1.625rem,1.625rem_+_0.84cqi_-_2.688px,var(--glowyx-size-4xl,1.875rem)))*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))] leading-[calc(var(--glowyx-text-title-xl-line,1.2)+var(--glowyx-text-leading-extra,0))] tracking-[calc(var(--glowyx-text-title-xl-spacing,-0.018em)*var(--glowyx-text-tracking,1))]",
    "font-[number:var(--glowyx-heading-weight,var(--glowyx-text-title-xl-weight,600))]",
  ],
  "title-lg": [
    "text-[length:max(0.75rem,var(--glowyx-text-title-lg-size,clamp(1.375rem,1.375rem_+_0.42cqi_-_1.344px,var(--glowyx-size-3xl,1.5rem)))*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))] leading-[calc(var(--glowyx-text-title-lg-line,1.25)+var(--glowyx-text-leading-extra,0))] tracking-[calc(var(--glowyx-text-title-lg-spacing,-0.014em)*var(--glowyx-text-tracking,1))]",
    "font-[number:var(--glowyx-heading-weight,var(--glowyx-text-title-lg-weight,600))]",
  ],
  "title-md": [
    "text-[length:max(0.75rem,var(--glowyx-text-title-md-size,clamp(1.1875rem,1.1875rem_+_0.21cqi_-_0.672px,var(--glowyx-size-2xl,1.25rem)))*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))] leading-[calc(var(--glowyx-text-title-md-line,1.35)+var(--glowyx-text-leading-extra,0))] tracking-[calc(var(--glowyx-text-title-md-spacing,-0.01em)*var(--glowyx-text-tracking,1))]",
    "font-[number:var(--glowyx-heading-weight,var(--glowyx-text-title-md-weight,600))]",
  ],
  "title-sm": [
    "text-[length:max(0.75rem,var(--glowyx-text-title-sm-size,var(--glowyx-size-xl,1.125rem))*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))] leading-[calc(var(--glowyx-text-title-sm-line,1.4)+var(--glowyx-text-leading-extra,0))] tracking-[calc(var(--glowyx-text-title-sm-spacing,-0.006em)*var(--glowyx-text-tracking,1))]",
    "font-[number:var(--glowyx-heading-weight,var(--glowyx-text-title-sm-weight,600))]",
  ],
  lead: [
    "text-[length:max(0.75rem,var(--glowyx-text-lead-size,clamp(1.125rem,1.125rem_+_0.42cqi_-_1.344px,var(--glowyx-size-2xl,1.25rem)))*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))] leading-[calc(var(--glowyx-text-lead-line,1.5)+var(--glowyx-text-leading-extra,0))] tracking-[calc(var(--glowyx-text-lead-spacing,0em)*var(--glowyx-text-tracking,1))]",
    "font-[number:var(--glowyx-text-lead-weight,400)]",
  ],
  "body-lg": [
    "text-[length:max(0.75rem,var(--glowyx-text-body-lg-size,var(--glowyx-size-xl,1.125rem))*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))] leading-[calc(var(--glowyx-text-body-lg-line,1.6)+var(--glowyx-text-leading-extra,0))] tracking-[calc(var(--glowyx-text-body-lg-spacing,0em)*var(--glowyx-text-tracking,1))]",
    "font-[number:var(--glowyx-text-body-lg-weight,400)]",
  ],
  body: [
    "text-[length:max(0.75rem,var(--glowyx-text-body-size,var(--glowyx-size-lg,1rem))*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))] leading-[calc(var(--glowyx-text-body-line,1.6)+var(--glowyx-text-leading-extra,0))] tracking-[calc(var(--glowyx-text-body-spacing,0em)*var(--glowyx-text-tracking,1))]",
    "font-[number:var(--glowyx-text-body-weight,400)]",
  ],
  "body-sm": [
    "text-[length:max(0.75rem,var(--glowyx-text-body-sm-size,var(--glowyx-size-md,0.875rem))*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))] leading-[calc(var(--glowyx-text-body-sm-line,1.5)+var(--glowyx-text-leading-extra,0))] tracking-[calc(var(--glowyx-text-body-sm-spacing,0em)*var(--glowyx-text-tracking,1))]",
    "font-[number:var(--glowyx-text-body-sm-weight,400)]",
  ],
  label: [
    "text-[length:max(0.75rem,var(--glowyx-text-label-size,var(--glowyx-size-md,0.875rem))*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))] leading-[calc(var(--glowyx-text-label-line,1.4)+var(--glowyx-text-leading-extra,0))] tracking-[calc(var(--glowyx-text-label-spacing,0em)*var(--glowyx-text-tracking,1))]",
    "font-[number:var(--glowyx-text-label-weight,500)]",
  ],
  caption: [
    "text-[length:max(0.75rem,var(--glowyx-text-caption-size,var(--glowyx-size-xs,0.75rem))*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))] leading-[calc(var(--glowyx-text-caption-line,1.45)+var(--glowyx-text-leading-extra,0))] tracking-[calc(var(--glowyx-text-caption-spacing,0.005em)*var(--glowyx-text-tracking,1))]",
    "font-[number:var(--glowyx-text-caption-weight,400)]",
  ],
  eyebrow: [
    "text-[length:max(0.75rem,var(--glowyx-text-eyebrow-size,var(--glowyx-size-xs,0.75rem))*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))] leading-[calc(var(--glowyx-text-eyebrow-line,1.4)+var(--glowyx-text-leading-extra,0))] tracking-[calc(var(--glowyx-text-eyebrow-spacing,0.08em)*var(--glowyx-text-tracking,1))]",
    "font-[number:var(--glowyx-text-eyebrow-weight,600)]",
  ],
  code: [
    "text-[length:var(--glowyx-text-code-size,0.875em)] leading-[calc(var(--glowyx-text-code-line,1.5)+var(--glowyx-text-leading-extra,0))] tracking-[calc(var(--glowyx-text-code-spacing,0em)*var(--glowyx-text-tracking,1))]",
    "font-[number:var(--glowyx-text-code-weight,400)]",
  ],
};

/**
 * More room between the lines of a headline in a language with signs above and below its letters: Arabic
 * and what is written like it, the languages of India and South East Asia, and Vietnamese. Without it the
 * signs of one line run into the next. By `lang`, and only where language-styles.css, which knows each
 * language better, isn't there. For whoever writes a headline's line height by hand:
 * `leading-[calc(1.08+var(--glowyx-text-leading-extra,var(--glowyx-script-room,0)))]`.
 */
export const scriptRoom =
  "[&:is(:lang(ar),:lang(fa),:lang(ps),:lang(ckb),:lang(sd),:lang(ug),:lang(ur),:lang(hi),:lang(mr),:lang(ne),:lang(sa),:lang(mai),:lang(bho),:lang(kok),:lang(bn),:lang(as),:lang(pa),:lang(gu),:lang(or),:lang(ta),:lang(te),:lang(kn),:lang(ml),:lang(si),:lang(th),:lang(lo),:lang(km),:lang(my),:lang(bo),:lang(dz),:lang(vi))]:[--glowyx-script-room:0.2]";

const weights: Table<"weight"> = {
  normal: "font-normal",
  medium: "font-medium",
  semibold: "font-semibold",
  bold: "font-bold",
};

const tones: Table<"tone"> = {
  default: "text-foreground",
  muted: "text-muted-foreground",
  primary: "text-primary",
  success: "text-success",
  // The theme's yellow is a fill: as text on white nobody could read it.
  warning: "text-[color-mix(in_oklab,--theme(--color-warning)_50%,--theme(--color-foreground))]",
  error: "text-destructive",
  inherit: "text-inherit",
};

const aligns: Table<"align"> = { start: "text-start", center: "text-center", end: "text-end" };

const wraps: Table<"wrap"> = {
  wrap: "text-wrap",
  balance: "text-balance",
  pretty: "text-pretty",
  nowrap: "text-nowrap",
};

const figures: Table<"numbers"> = {
  normal: "normal-nums",
  tabular: "tabular-nums",
  oldstyle: "oldstyle-nums",
};

const clamps = [
  "line-clamp-1",
  "line-clamp-2",
  "line-clamp-3",
  "line-clamp-4",
  "line-clamp-5",
  "line-clamp-6",
] as const;

/** A whole number of lines, or nothing for what is none, such as 0 or NaN. */
const wholeLines = (lines: number | undefined) =>
  lines !== undefined && lines >= 1 && lines < Number.POSITIVE_INFINITY
    ? Math.floor(lines)
    : undefined;

/** The classes for a look, as one string: "" when nothing is asked for. A caller's own go after it, with `cn`. */
export function textClasses({
  size,
  weight,
  tone,
  align,
  wrap,
  numbers,
  trim,
  lines,
}: TextLook): string {
  const [text, ownWeight] = size ? sizes[size] : [];
  const count = wholeLines(lines);
  return [
    text,
    size?.startsWith("display") && scriptRoom,
    weight ? weights[weight] : ownWeight,
    tone && tones[tone],
    align && aligns[align],
    wrap && wraps[wrap],
    numbers && figures[numbers],
    trim && "[text-box:trim-both_cap_alphabetic]",
    count && (clamps[count - 1] ?? "line-clamp-(--glowyx-text-lines)"),
  ]
    .filter(Boolean)
    .join(" ");
}

/** The style that `lines` needs beside its class when it is over 6, and nothing otherwise. */
export function textLines(
  lines: number | undefined,
): { "--glowyx-text-lines": number } | undefined {
  const count = wholeLines(lines);
  return count && count > clamps.length ? { "--glowyx-text-lines": count } : undefined;
}
