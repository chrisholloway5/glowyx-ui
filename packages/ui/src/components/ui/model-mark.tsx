import { cn } from "cn";
import { Sparkle } from "lucide-react";
import { type ForwardedRef, forwardRef, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import { seeded, seedOf } from "../../lib/seeded-random.js";

type ModelMarkColor =
  "neutral" | "primary" | "chart-1" | "chart-2" | "chart-3" | "chart-4" | "chart-5";

export interface ModelMarkOwnProps {
  /** The model or its maker. The letters, the pattern and the tone "auto" come from it. */
  name: string | null | undefined;
  /** Letters of your own instead. Two fit best; no more than four are drawn. */
  initials?: string | undefined;
  /** The colour. `"auto"` takes one of the five of a chart, always the same for a name. Default `"neutral"`. */
  tone?: ModelMarkColor | "auto" | undefined;
  /** Default `"rounded"`. */
  shape?: "rounded" | "circle" | "hexagon" | undefined;
  /** 16, 24, 32 or 40px. The smallest has room for one letter. Default `"md"`. */
  size?: "xs" | "sm" | "md" | "lg" | undefined;
  /**
   * Draws two circles and a line behind the letters, placed by the name, so that marks with the same
   * letters still differ. Default `false`.
   */
  pattern?: boolean | undefined;
  /**
   * Whether the name stands beside the mark, so that screen readers can pass over it. `false` makes it
   * an image with that name. Default `true`.
   */
  decorative?: boolean | undefined;
  /** A drawing in place of the letters, such as a logo you have the right to use. */
  children?: ReactNode | undefined;
}

export type ModelMarkProps = ModelMarkOwnProps & Omit<PartProps<"span">, "children">;

/**
 * The letters of a model's name: the first of its first two words, or the first two of a single word.
 * A number begins a word, so "Nova 3", "nova-3" and "acme/Nova3" are all "N3". A Chinese, Japanese or
 * Korean name gives its first character. Without a name it is "", for which `ModelMark` draws a spark.
 */
export function modelInitials(name: string | null | undefined): string {
  const whole = name ?? "";
  // The maker in front of an id, and what stands in brackets, say less than the model itself.
  const parts = whole.replace(/\([^()]*\)|\[[^[\]]*\]/g, " ").split("/");
  const own = parts.filter((part) => /[\p{L}\p{N}]/u.test(part)).at(-1) ?? "";
  const [first, second] = own
    .replace(/['’]/g, "")
    .replace(/(\p{L}\p{M}*)(?=\p{N})/gu, "$1 ")
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean);
  if (!first) return initialsOf(whole);
  if (second) return initialsOf(`${first} ${second}`);
  return initialsOf(first.replace(/^(\P{M}\p{M}*)/u, "$1 "));
}

/** One whole character, as people see it: a flag, or an emoji with all that is joined to it. */
const character =
  /\p{RI}{2}|\P{M}[\p{M}\p{Emoji_Modifier}]*(?:\u200d\P{M}[\p{M}\p{Emoji_Modifier}]*)*/gu;

/** Spelling makes no difference: "Nova 3" and "nova-3" look the same. */
const keyOf = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "") || name;

const colors = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"] as const;

/**
 * An opaque tint of the card, so that the letters read the same on whatever is behind the mark. They
 * are the tone, brought so near to the text colour that all have 4.5:1, also over the pattern.
 */
const tinted =
  "[--glowyx-model-mark-fill:color-mix(in_oklab,var(--glowyx-model-mark-tone)_calc(12%_+_6%_*_var(--glow-dark,0)),--theme(--color-card))] [--glowyx-model-mark-ink:color-mix(in_oklab,var(--glowyx-model-mark-tone)_calc(54%_-_6%_*_var(--glow-dark,0)),--theme(--color-card-foreground))]";

const toneClasses: Record<ModelMarkColor, string> = {
  neutral:
    "[--glowyx-model-mark-tone:--theme(--color-foreground)] [--glowyx-model-mark-fill:--theme(--color-muted)] [--glowyx-model-mark-ink:--theme(--color-foreground)]",
  primary: `[--glowyx-model-mark-tone:--theme(--color-primary)] ${tinted}`,
  "chart-1": `[--glowyx-model-mark-tone:--theme(--color-chart-1)] ${tinted}`,
  "chart-2": `[--glowyx-model-mark-tone:--theme(--color-chart-2)] ${tinted}`,
  "chart-3": `[--glowyx-model-mark-tone:--theme(--color-chart-3)] ${tinted}`,
  "chart-4": `[--glowyx-model-mark-tone:--theme(--color-chart-4)] ${tinted}`,
  "chart-5": `[--glowyx-model-mark-tone:--theme(--color-chart-5)] ${tinted}`,
};

const sizeClasses = {
  xs: "size-4 text-[0.625rem]",
  sm: "size-6 text-[0.6875rem]",
  md: "size-8 text-[0.8125rem]",
  lg: "size-10 text-base",
};

const surface = [
  // The clear line is what forced colours leave of the shape.
  "border border-transparent bg-(--glowyx-model-mark-fill)",
  // The edge that catches the light, which only a dark surface shows.
  "inset-shadow-[0_1px_0_color-mix(in_oklab,--theme(--color-foreground)_calc(12%_*_var(--glow-dark,0)),transparent)]",
].join(" ");

const shapeClasses = {
  rounded: `rounded-(--glowyx-model-mark-radius,33%) ${surface}`,
  circle: `rounded-full ${surface}`,
  // A picture is cut to the shape. The shape itself is drawn, or forced colours would have no line.
  hexagon:
    "[&>img]:[clip-path:polygon(50%_1.5%,92%_26%,92%_74%,50%_98.5%,8%_74%,8%_26%)] [&>[data-slot=model-mark-pattern]]:[clip-path:polygon(50%_1.5%,92%_26%,92%_74%,50%_98.5%,8%_74%,8%_26%)]",
};

/** More letters are smaller ones. */
const lengthClasses = ["", "", "", "text-[0.75em]", "text-[0.55em]"];

const layer = "absolute inset-0 -z-1 size-full";

function Hexagon() {
  return (
    <svg data-slot="model-mark-shape" aria-hidden="true" viewBox="0 0 24 24" className={layer}>
      {/* The line has the colour of the fill and rounds the corners. */}
      <path
        data-slot="model-mark-outline"
        d="M12 2.4 20.3 7.2v9.6L12 21.6 3.7 16.8V7.2Z"
        strokeWidth="4"
        strokeLinejoin="round"
        className="fill-(--glowyx-model-mark-fill) stroke-(--glowyx-model-mark-fill) forced-colors:fill-[Canvas] forced-colors:stroke-1 forced-colors:stroke-[CanvasText]"
      />
    </svg>
  );
}

function Pattern({ name }: { name: string }) {
  const next = seeded(seedOf(keyOf(name)));
  const between = (from: number, to: number) => Number((from + next() * (to - from)).toFixed(1));
  // The large one keeps to an edge, so that every mark has some of it in sight and some cut off.
  const large = next() < 0.5 ? [between(0, 24), 24] : [24, between(0, 24)];
  return (
    <svg
      data-slot="model-mark-pattern"
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={cn(
        layer,
        // On a dark fill the same share of a tone is brighter, and the letters would lose against it.
        "opacity-[calc(1_-_0.25_*_var(--glow-dark,0))] fill-(--glowyx-model-mark-tone) stroke-(--glowyx-model-mark-tone) forced-colors:hidden",
      )}
    >
      <circle cx={large[0]} cy={large[1]} r={between(7, 13)} strokeWidth="0" opacity="0.12" />
      <circle
        cx={between(2, 22)}
        cy={between(1, 9)}
        r={between(3, 6)}
        strokeWidth="0"
        opacity="0.12"
      />
      <path d={`M${between(-2, 26)} -2 ${between(-2, 26)} 26`} strokeWidth="1.5" opacity="0.16" />
    </svg>
  );
}

/**
 * A neutral mark for a model or its maker, drawn from its name. The same name always gives the same
 * mark. The library ships no logos: put one that you may use inside.
 */
export const ModelMark = forwardRef<HTMLElement, ModelMarkProps>(function ModelMark(
  {
    name,
    initials,
    tone = "neutral",
    shape = "rounded",
    size = "md",
    pattern = false,
    decorative = true,
    children,
    ...props
  },
  ref,
) {
  const words = name?.trim() ?? "";
  const color =
    tone === "auto" ? (colors[seedOf(keyOf(words)) % colors.length] ?? "chart-1") : tone;
  // The joiner that keeps two Arabic letters apart isn't a letter.
  const letters = (initials?.trim() || modelInitials(words)).match(character) ?? [];
  const shown = letters.slice(0, size === "xs" ? 1 : 4);
  const drawing =
    children ??
    (shown.length > 0 ? (
      <span
        data-slot="model-mark-letters"
        className={cn(
          // Without the plate that forced colours put behind text: it covers the outline of a small mark.
          "whitespace-nowrap forced-colors:text-[CanvasText] forced-colors:forced-color-adjust-none",
          lengthClasses[shown.length],
        )}
      >
        {shown.join("")}
      </span>
    ) : (
      <Sparkle data-slot="model-mark-spark" aria-hidden="true" />
    ));
  const isImage = !decorative && words !== "";
  return usePart(
    "span",
    "model-mark",
    cn(
      "relative isolate inline-flex shrink-0 select-none items-center justify-center overflow-hidden font-medium text-(--glowyx-model-mark-ink) leading-none [print-color-adjust:exact]",
      "[&>img]:size-full [&>img]:object-cover [&>svg:not([class*='size-'])]:size-3/5",
      toneClasses[color],
      sizeClasses[size],
      shapeClasses[shape],
    ),
    {
      ...props,
      children: (
        <>
          {shape === "hexagon" && <Hexagon />}
          {pattern && words !== "" && <Pattern name={words} />}
          {drawing}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "data-tone": color,
      "data-shape": shape,
      "data-size": size,
      ...(isImage ? { role: "img", "aria-label": words } : { "aria-hidden": true }),
    },
  );
});
