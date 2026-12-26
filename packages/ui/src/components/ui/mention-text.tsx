import { cn } from "cn";
import { type ForwardedRef, Fragment, forwardRef, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";

/** Somebody or something that a text names. */
export interface Mention {
  /** The sign before the name: `@` for people, `#` for topics, `/` for commands. */
  trigger: string;
  /** What the name stands for in your data, such as `user:12`. */
  id: string;
  /** The name as it was when the text was written. */
  label: string;
}

export interface ParseMentionsOptions {
  /** The signs that begin a mention. Default `["@", "#", "/"]`. */
  triggers?: readonly string[] | undefined;
}

const defaultTriggers = ["@", "#", "/"];

const escaped = (text: string, signs: RegExp) => text.replace(signs, "\\$&");
const unescaped = (text: string) => text.replace(/\\([\s\S])/g, "$1");

/**
 * Writes a mention as it stands in a stored text: `@[Ada](user:12)`. Brackets in the name and
 * parentheses in the id are escaped, so `parseMentions` reads back what went in.
 */
export function formatMention({ trigger, id, label }: Mention): string {
  return `${trigger}[${escaped(label, /[\\[\]]/g)}](${escaped(id, /[\\()]/g)})`;
}

/**
 * Splits a stored text into its plain pieces and its mentions, in order. What isn't whole, or begins
 * with another sign, stays plain text. For notices, keep the parts that aren't strings.
 */
export function parseMentions(
  text: string,
  { triggers = defaultTriggers }: ParseMentionsOptions = {},
): (string | Mention)[] {
  // The longest first: of `@` and `@@`, the second would never be found.
  const signs = [...triggers]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((sign) => sign.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&"));
  if (signs.length === 0) return text ? [text] : [];
  // Neither half can run past the sign that would begin another one, so a text full of brackets
  // takes no longer than any other.
  const pattern = new RegExp(
    `(${signs.join("|")})\\[((?:\\\\.|[^\\\\[\\]])*)\\]\\(((?:\\\\.|[^\\\\()])+)\\)`,
    "gs",
  );
  const parts: (string | Mention)[] = [];
  let end = 0;
  for (const found of text.matchAll(pattern)) {
    const [whole, trigger = "", label = "", id = ""] = found;
    if (found.index > end) parts.push(text.slice(end, found.index));
    parts.push({ trigger, id: unescaped(id), label: unescaped(label) });
    end = found.index + whole.length;
  }
  if (end < text.length) parts.push(text.slice(end));
  return parts;
}

export interface MentionTextOwnProps extends ParseMentionsOptions {
  /** The stored text, such as `"Thanks @[Ada](user:12)"`. An empty one draws nothing. */
  value: string;
  /**
   * Draws a mention, for a link, a button or the present name of somebody who was renamed. The tint
   * stays around it. `undefined` leaves the mention as it is.
   */
  renderMention?: ((mention: Mention) => ReactNode) | undefined;
  /** `tint` puts a soft colour behind each mention, `plain` only makes it heavier. Default `"tint"`. */
  variant?: "tint" | "plain" | undefined;
}

export type MentionTextProps = MentionTextOwnProps & Omit<PartProps<"p">, "children">;

const variants = {
  // No room before and after it, so that the line breaks where it did in the field. A mention that
  // goes on in the next line is tinted there too.
  tint: [
    "box-decoration-clone rounded-[0.25em] font-medium [print-color-adjust:exact]",
    "bg-[color-mix(in_oklab,var(--glowyx-mention-text-fill,--theme(--color-primary))_calc(12%+8%*var(--glow-dark,0)),transparent)]",
    // On its own tint the primary colour is a little weak in the dark, so it goes towards the text's.
    "text-[color-mix(in_oklab,--theme(--color-foreground)_calc(12%+18%*var(--glow-dark,0)),var(--glowyx-mention-text-fill,--theme(--color-primary)))]",
  ].join(" "),
  plain: "font-semibold",
};

/**
 * Shows a text in which people, topics or commands are mentioned, as a mentions field stores it.
 * Everything else in it is plain text, whatever it looks like, and its line breaks stay. It has no
 * state, so a server can draw it.
 */
export const MentionText = forwardRef<HTMLParagraphElement, MentionTextProps>(function MentionText(
  { value, renderMention, variant = "tint", triggers, ...props },
  ref,
) {
  const parts = parseMentions(value, { triggers });
  const drawn = usePart(
    "p",
    "mention-text",
    "min-w-0 whitespace-pre-wrap wrap-anywhere",
    {
      ...props,
      children: parts.map((part, index) => {
        // The parts are the text's own: they have no other name than their place.
        const key = `${index}`;
        if (typeof part === "string") return <Fragment key={key}>{part}</Fragment>;
        const own = renderMention?.(part);
        return (
          <span
            key={key}
            // A name in another script keeps its own order, and the comma after it its place.
            dir="auto"
            data-slot="mention-text-mention"
            data-trigger={part.trigger}
            className={cn(variants[variant])}
          >
            {own === undefined ? `${part.trigger}${part.label || part.id}` : own}
          </span>
        );
      }),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-variant": variant },
  );
  return value ? drawn : null;
});
