import { cn } from "cn";
import {
  cloneElement,
  createElement,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactNode,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { unwrapElement } from "../../lib/unwrap-element.js";

export interface DropCapOwnProps {
  /** How many lines tall the letter is. Default 3. */
  lines?: 2 | 3 | 4 | 5 | undefined;
  /**
   * `drop` is sunk into the text, `raised` stands on the first line, `margin` hangs outside of the text
   * where the window is wide enough for that, and `box` stands in a filled square. Default `"drop"`.
   */
  variant?: "drop" | "raised" | "margin" | "box" | undefined;
  /** The font of the letter: that of headings, or that of the text. Default `"heading"`. */
  font?: "heading" | "inherit" | undefined;
  /** The colour: of the letter, or of the square. Default `"default"`; for a `box`, `"primary"`. */
  tone?: "default" | "primary" | "glow" | undefined;
  /** Sets so many of the first words in small capitals, to lead from the letter into the text. Default 0. */
  smallCaps?: number | undefined;
}

export type DropCapProps = DropCapOwnProps & PartProps<"p">;

/** Fewer characters than this fill no lines beside a letter. */
const ENOUGH = 40;

/** Letters that join, hang from a line or stand in stacks: alone, the first one is another shape. */
const joining = /[\u0600-\u109f\u1780-\u18af\ufb50-\ufdff\ufe70-\ufeff]/;
/** Signs that fill a square. */
const square = /[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff]/;

/** The text of a node, and whether that is all of it: what a component draws can't be known here. */
function textIn(given: ReactNode): { text: string; whole: boolean } {
  const node = unwrapElement(given);
  if (typeof node === "string" || typeof node === "number") return { text: `${node}`, whole: true };
  if (Array.isArray(node)) {
    const parts = node.map(textIn);
    return {
      text: parts.map(({ text }) => text).join(""),
      whole: parts.every(({ whole }) => whole),
    };
  }
  if (!isValidElement<{ children?: ReactNode; dangerouslySetInnerHTML?: unknown }>(node)) {
    return { text: "", whole: true };
  }
  const { children, dangerouslySetInnerHTML } = node.props;
  const inside = textIn(children);
  const plain = typeof node.type === "string" && dangerouslySetInnerHTML === undefined;
  return { text: inside.text, whole: inside.whole && plain };
}

/** Puts the first words into an element with small capitals. A word is never split. */
function withSmallCaps(given: ReactNode, words: number): ReactNode {
  const node = unwrapElement(given);
  if (typeof node === "string") {
    const [, first, rest] =
      new RegExp(`^(\\s*(?:\\S+\\s+){0,${words - 1}}\\S+)([\\s\\S]*)$`).exec(node) ?? [];
    if (!first) return node;
    return (
      <>
        <span
          data-slot="drop-cap-words"
          className="tracking-[calc(0.04em*var(--glowyx-text-tracking,1))] [font-variant-caps:small-caps]"
        >
          {first}
        </span>
        {rest}
      </>
    );
  }
  if (Array.isArray(node)) {
    const at = node.findIndex((child) => textIn(child).text.trim() !== "");
    const all = node.map((child, i) => (i === at ? withSmallCaps(child, words) : child));
    // Spread, as JSX does it: these need no keys.
    return createElement(Fragment, null, ...all);
  }
  if (isValidElement<{ children?: ReactNode }>(node) && node.props.children !== undefined) {
    return cloneElement(node, undefined, withSmallCaps(node.props.children, words));
  }
  return node;
}

/** How wide the letter is about, in ems of its own, for the one that hangs in the margin. */
function widthOf(text: string): number {
  const [, quote, letter = ""] = /^\s*(\p{P}*)(.)/u.exec(text) ?? [];
  const [plain = ""] = letter.normalize("NFD");
  const own =
    square.test(letter) || /[MWÆŒЖМФШЩЫЮ]/.test(plain)
      ? 1.05
      : /[IJ]/.test(plain)
        ? 0.5
        : /[BEFLPSTZ\d]/.test(plain)
          ? 0.76
          : 0.86;
  return own + (quote ? 0.5 : 0);
}

const lineClasses = {
  2: "[--drop-cap-lines:var(--glowyx-drop-cap-lines,2)]",
  3: "[--drop-cap-lines:var(--glowyx-drop-cap-lines,3)]",
  4: "[--drop-cap-lines:var(--glowyx-drop-cap-lines,4)]",
  5: "[--drop-cap-lines:var(--glowyx-drop-cap-lines,5)]",
} as const;

/*
 * The letter's size, so that its capitals reach from the top of the first line's to the base of the last
 * line: in the size of a font, `lh` and `cap` are those of the text around. The font is then adjusted so
 * that its capitals are 0.7 of its size, whatever font it is. Of square signs it is 0.88, and two lines.
 */
const metrics = cn(
  "[--glowyx-drop-cap-body:1cap] [--glowyx-drop-cap-ratio:0.7]",
  "[&:is(:lang(ja),:lang(zh),:lang(ko))]:[--glowyx-drop-cap-body:0.88em] [&:is(:lang(ja),:lang(zh),:lang(ko))]:[--drop-cap-lines:var(--glowyx-drop-cap-lines,2)] [&:is(:lang(ja),:lang(zh),:lang(ko))]:[--glowyx-drop-cap-ratio:0.88]",
);
const letterSize =
  "first-letter:text-[length:calc(((var(--drop-cap-lines)-1)*1lh+var(--glowyx-drop-cap-body))/var(--glowyx-drop-cap-ratio))] first-letter:[font-size-adjust:cap-height_var(--glowyx-drop-cap-ratio)]";

/** A float as tall as its lines, with the capital in its middle. */
const float = cn(
  letterSize,
  // A little less room below than above, or a fraction of a pixel takes one line more.
  "first-letter:float-start first-letter:me-[0.1em] first-letter:-mb-[0.05em] first-letter:leading-[calc(var(--drop-cap-lines)*1lh)]",
);
/** Firefox makes such a float as tall as the letter that is drawn, so the rest is a margin there. */
const firefoxMargin =
  "supports-[-moz-appearance:none]:first-letter:mt-[calc((1lh-var(--glowyx-drop-cap-ratio)*1em)/2)] supports-[-moz-appearance:none]:first-letter:mb-[calc((1lh-var(--glowyx-drop-cap-ratio)*1em)/2-0.1em)]";
/**
 * Chrome and Safari have initial letters, and know where the capitals of a font are: many a font has them
 * off the middle. They also leave room for the tail of a Q. What the float needs is taken back.
 */
const initial = cn(
  "supports-[(initial-letter:2)_or_(-webkit-initial-letter:2)]:first-letter:float-none supports-[(initial-letter:2)_or_(-webkit-initial-letter:2)]:first-letter:[-webkit-initial-letter:var(--drop-cap-lines)] supports-[(initial-letter:2)_or_(-webkit-initial-letter:2)]:first-letter:[initial-letter:var(--drop-cap-lines)]",
  "supports-[(initial-letter:2)_or_(-webkit-initial-letter:2)]:first-letter:me-[calc(var(--drop-cap-lines)*0.07lh)] supports-[(initial-letter:2)_or_(-webkit-initial-letter:2)]:first-letter:mb-0",
  "supports-[(initial-letter:2)_or_(-webkit-initial-letter:2)]:first-letter:text-[length:1em] supports-[(initial-letter:2)_or_(-webkit-initial-letter:2)]:first-letter:leading-[inherit] supports-[(initial-letter:2)_or_(-webkit-initial-letter:2)]:first-letter:[font-size-adjust:none]",
);

const variants = {
  drop: cn(float, firefoxMargin, initial),
  raised: cn(letterSize, "first-letter:me-[0.03em] first-letter:leading-[0.8]"),
  // Chrome lays the first line over an initial letter that stands outside, so this one stays a float.
  margin: cn(
    float,
    firefoxMargin,
    // A light is drawn only as far as the float goes, and in some fonts the letter stands lower than that.
    "first-letter:pb-[0.12em] first-letter:-mb-[0.17em] supports-[-moz-appearance:none]:first-letter:mb-[calc((1lh-var(--glowyx-drop-cap-ratio)*1em)/2-0.22em)]",
    "md:first-letter:ms-[calc((var(--glowyx-drop-cap-width,0.86)+0.1)*-1em)]",
  ),
  // The square is as tall as its lines, and in a font that stands low it would reach into the next one and
  // push that aside too. So a little less room is kept free below than it takes.
  // Chrome and Safari know no `padding-inline` on a first letter, so this is the one with four sides.
  box: cn(
    float,
    initial,
    "first-letter:rounded-(--glowyx-drop-cap-radius,--theme(--radius-md)) first-letter:[padding:calc((1lh-var(--glowyx-drop-cap-ratio)*1em)/2)_0.14em] first-letter:[print-color-adjust:exact]",
    "supports-[(initial-letter:2)_or_(-webkit-initial-letter:2)]:first-letter:[padding:calc((1lh-1cap)/2-1px)_0.5em] supports-[(initial-letter:2)_or_(-webkit-initial-letter:2)]:first-letter:-mb-[0.15em]",
  ),
} as const;

// The two lights are mixed with the text's colour, so that they have 4.5:1 on the page in both modes.
const glow =
  "first-letter:bg-[linear-gradient(135deg,color-mix(in_oklab,var(--glow-1,oklch(0.58_0.22_265))_90%,var(--foreground)),color-mix(in_oklab,var(--glow-2,oklch(0.7_0.19_30))_65%,var(--foreground)))]";

const tones = {
  default: "first-letter:text-foreground",
  primary: "first-letter:text-(color:--glowyx-drop-cap-fill,--theme(--color-primary))",
  glow: cn(
    glow,
    "first-letter:bg-clip-text first-letter:text-transparent forced-colors:first-letter:bg-none forced-colors:first-letter:text-[CanvasText] print:first-letter:[print-color-adjust:exact]",
  ),
} as const;

const boxTones = {
  default: "first-letter:bg-foreground first-letter:text-background",
  primary:
    "first-letter:bg-(--glowyx-drop-cap-fill,--theme(--color-primary)) first-letter:text-primary-foreground",
  glow: cn(glow, "first-letter:text-background"),
} as const;

/**
 * A paragraph that begins with a large letter over several lines. It is the paragraph itself, a `p`;
 * `render` makes it another element. The letter is drawn by CSS alone, so the text stays one text.
 */
export const DropCap = forwardRef<HTMLElement, DropCapProps>(function DropCap(
  {
    lines = 3,
    variant = "drop",
    font = "heading",
    tone = variant === "box" ? "primary" : "default",
    smallCaps = 0,
    render,
    style,
    children,
    ...props
  },
  ref,
) {
  // A paragraph inside is the one that begins with the letter: a second one round it is no HTML.
  const child = unwrapElement(children);
  const paragraph =
    isValidElement<{ children?: ReactNode }>(child) && child.type === "p" ? child : undefined;
  const { children: inside, ...own } = paragraph?.props ?? {};
  const inner = paragraph ? inside : children;
  const { text, whole } = textIn(paragraph ?? children);
  // A quotation mark at the start says nothing of the script.
  const [first = ""] = /[^\s\p{P}\p{S}]/u.exec(text) ?? [];
  const drawn = !(whole && text.trim().length < ENOUGH) && !joining.test(first);
  const words = drawn && smallCaps >= 1 ? Math.floor(smallCaps) : 0;

  return usePart(
    "p",
    "drop-cap",
    drawn
      ? cn(
          // The next paragraph starts below the letter, however short this one is.
          "flow-root",
          metrics,
          lineClasses[lines],
          "first-letter:font-normal first-letter:tracking-normal first-letter:[font-variant-caps:normal]",
          font === "heading" && "first-letter:[font-family:var(--font-heading,inherit)]",
          variants[variant],
          (variant === "box" ? boxTones : tones)[tone],
          // Where letters join, the first one can't be drawn alone. The language may be that of the page.
          "[&:is(:lang(ar),:lang(fa),:lang(ur),:lang(ps),:lang(ug),:lang(ckb),:lang(sd),:lang(ks))::first-letter]:[all:revert] [&:is(:lang(hi),:lang(mr),:lang(ne),:lang(sa),:lang(bn),:lang(pa),:lang(gu),:lang(or),:lang(ta),:lang(te),:lang(kn),:lang(ml),:lang(si),:lang(th),:lang(lo),:lang(km),:lang(my),:lang(bo))::first-letter]:[all:revert]",
        )
      : "",
    {
      ...props,
      render: render ?? (paragraph && <p {...own} />),
      style: {
        ...(drawn && variant === "margin" && whole && { "--glowyx-drop-cap-width": widthOf(text) }),
        ...style,
      } as typeof style,
      children: words ? withSmallCaps(inner, words) : inner,
    },
    ref,
    { "data-variant": variant, "data-tone": tone, "data-lines": lines },
  );
});
