import { cn } from "cn";
import { Children, Fragment, forwardRef, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { toneRing } from "../../lib/tone-styles.js";
import { textClasses } from "../../lib/type-classes.js";

export interface CodeOwnProps {
  /** On a quiet surface, in a line of its own, or nothing but the font. Default `"soft"`. */
  variant?: "soft" | "outline" | "plain" | undefined;
  /** What it means. The default one takes the colour around it, also that of a link. Default `"default"`. */
  tone?: "default" | "primary" | "success" | "warning" | "error" | undefined;
  /**
   * `anywhere` breaks a long path after its slashes, dots and dashes, and anywhere if it must. `none` keeps
   * it on one line, however long. Default `"anywhere"`.
   */
  wrap?: "anywhere" | "none" | undefined;
}

export type CodeProps = CodeOwnProps & PartProps<"code">;

/** A word up to this long goes to the next line whole: `-g` and `--save-dev` mustn't break at their dashes. */
const SHORT = 12;

/**
 * After slashes, and after a dot, underscore or dash between two longer parts. A file's ending stays with its name.
 * What follows is asked first: a look back from each sign of a long row of them takes seconds.
 */
const breaks = /(?=[^/\\])(?<=[^/\\][/\\]+)|(?=[^/\\._-]{2})(?![a-z]{2,4}$)(?<=[^/\\._-][._-]+)/;

/** The text with the places where it may break. They are elements, so nobody copies them. */
function withBreaks(text: string): ReactNode {
  return text.split(/(\s+)/).map((word, i) => {
    let drawn: ReactNode = word;
    if (word.length > SHORT) {
      drawn = word.split(breaks).map((part, j) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: parts of one text, which have no state.
        <Fragment key={j}>
          {j > 0 && <wbr />}
          {part}
        </Fragment>
      ));
    } else if (/[^\w.\s]/.test(word)) {
      drawn = (
        <span data-slot="inline-code-word" className="whitespace-pre">
          {word}
        </span>
      );
    }
    // biome-ignore lint/suspicious/noArrayIndexKey: parts of one text, which have no state.
    return <Fragment key={i}>{drawn}</Fragment>;
  });
}

/** The children, with breaks in what is text. `src/{name}` comes as two, and is one path. */
function breakable(children: ReactNode): ReactNode {
  const parts: ReactNode[] = [];
  let text = "";
  for (const child of [...Children.toArray(children), null]) {
    if (typeof child === "string" || typeof child === "number") {
      text += child;
      continue;
    }
    if (text) parts.push(<Fragment key={`text-${parts.length}`}>{withBreaks(text)}</Fragment>);
    text = "";
    if (child !== null) parts.push(child);
  }
  return parts;
}

const variantClasses = {
  soft: "border-[color-mix(in_oklab,var(--glowyx-tone)_13%,transparent)] bg-[color-mix(in_oklab,var(--glowyx-tone)_7%,transparent)]",
  outline: "border-[color-mix(in_oklab,var(--glowyx-tone)_45%,transparent)]",
  plain: "",
} as const;

/** A name, a value or a command inside a sentence. For whole lines of code there is Code Block. */
export const Code = forwardRef<HTMLElement, CodeProps>(function Code(
  { variant = "soft", tone = "default", wrap = "anywhere", children, ...props },
  ref,
) {
  return usePart(
    "code",
    "inline-code",
    cn(
      textClasses({ size: "code" }),
      // Its own line is lower than that of any text style, so that it never pushes the text's lines apart.
      "font-[number:inherit] leading-[1.2]",
      // Never one name alone: browsers make text in a bare `monospace` smaller, by a rule from the nineties.
      "[font-family:var(--glowyx-font-mono,var(--font-mono,ui-monospace,monospace)),ui-monospace,monospace] [font-size-adjust:0.53]",
      // What people have to type is shown sign by sign: != stays two, and no line adds a hyphen.
      "normal-case hyphens-none [font-variant-ligatures:none]",
      wrap === "none" ? "whitespace-pre" : "wrap-anywhere min-w-0 whitespace-pre-wrap",
      // Not with box-decoration-break: clone. Chromium forgets the room at the end of a line that breaks,
      // so the box would stick out of the text, and a phone's page would scroll sideways.
      variant !== "plain" &&
        "rounded-(--glowyx-inline-code-radius,min(calc(var(--radius)/2),0.35em)) border px-(--glowyx-inline-code-pad,0.35em) py-[0.04em]",
      tone === "default"
        ? "[--glowyx-tone:currentColor]"
        : [
            toneRing[tone === "primary" ? "brand" : tone],
            // A status colour on its own tint is hard to read, so it is mixed with that of the text.
            "text-[color-mix(in_oklab,var(--glowyx-tone)_65%,--theme(--color-foreground))]",
          ],
      variantClasses[variant],
    ),
    {
      ...props,
      children: wrap === "none" || children == null ? children : breakable(children),
    },
    ref,
    { "data-variant": variant, "data-tone": tone, dir: "ltr", translate: "no" },
  );
});
