"use client";

import { cn } from "cn";
import {
  Children,
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type ReactNode,
  useRef,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { unwrapElement } from "../../lib/unwrap-element.js";

export interface InlineListChangeDetails {
  reason: "trigger-press";
  event: Event;
}

export interface InlineListOwnProps {
  /** The names or facts: text, links or anything else that stands in a line. Or give them as children. */
  items?: readonly ReactNode[] | undefined;
  /**
   * What stands between them. `and`, `or` and `comma` read as a sentence, in the words and signs of the
   * language. `dot`, `slash` and `line` part facts from each other. Default `"and"`.
   */
  type?: "and" | "or" | "comma" | "dot" | "slash" | "line" | undefined;
  /** Shows so many, and says how many more there are. One more is simply shown. Default: all of them. */
  max?: number | undefined;
  /** What says how many more there are: plain `"text"`, or a `"button"` that shows them. Default `"text"`. */
  more?: "text" | "button" | undefined;
  /** The words for how many more there are. Default: `3 more`. */
  moreLabel?: ((count: number) => string) | undefined;
  /** What a screen reader calls the button. It has to hold the words of `moreLabel`. Default: `Show 3 more`. */
  showMoreLabel?: ((count: number) => string) | undefined;
  /** Whether all of them are shown, when you keep that yourself. */
  expanded?: boolean | undefined;
  /** Whether all of them are shown at first. Default `false`. */
  defaultExpanded?: boolean | undefined;
  /** Called when the button asks for all of them. */
  onExpandedChange?: ((expanded: boolean, details: InlineListChangeDetails) => void) | undefined;
  /** The language of the words between. Default: the visitor's own, once the page is awake. */
  locale?: Intl.LocalesArgument | undefined;
  /** What is shown when there is nothing to list. Default: nothing at all. */
  fallback?: ReactNode | undefined;
}

export type InlineListProps = InlineListOwnProps &
  Omit<PartProps<"span">, keyof InlineListOwnProps>;

/** The words of an item, as far as they can be read from here. "o" becomes "u" before some of them. */
function wordsOf(given: ReactNode): string {
  const node = unwrapElement(given);
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(wordsOf).join("");
  return isValidElement<{ children?: ReactNode }>(node) ? wordsOf(node.props.children) : "";
}

/** What stands before the first item, and after each of them. */
function joints(
  words: readonly string[],
  type: "and" | "or" | "comma",
  locale: Intl.LocalesArgument,
): { before: string; after: string[] } {
  const after = words.map(() => "");
  let before = "";
  const list = new Intl.ListFormat(locale as string | string[], {
    type: type === "or" ? "disjunction" : "conjunction",
  });
  if (type === "comma") {
    // The sign between the first two of three. Arabic has the word for "and" there.
    const sign = list.formatToParts(["a", "b", "c"]).find((part) => part.type === "literal")?.value;
    const comma =
      !sign || /[\p{L}\p{N}]/u.test(sign) ? (/^\s*و/.test(sign ?? "") ? "، " : ", ") : sign;
    return { before, after: after.map((_, i) => (i < words.length - 1 ? comma : "")) };
  }
  let item = -1;
  for (const { type, value } of list.formatToParts(words)) {
    if (type === "element") item += 1;
    else if (item < 0) before += value;
    else after[item] += value;
  }
  return { before, after };
}

const signs = {
  dot: (
    <span
      data-slot="inline-list-dot"
      className="size-[0.2em] rounded-full border-[0.1em] border-current"
    />
  ),
  slash: "/",
  line: (
    <span data-slot="inline-list-line" className="h-[0.95em] border-current border-s opacity-50" />
  ),
} as const;

const moreClasses =
  "relative cursor-(--glowyx-cursor-action,pointer) rounded-sm text-muted-foreground underline decoration-current/40 underline-offset-[0.2em] transition-colors duration-150 after:absolute after:-inset-x-1 after:-inset-y-1.5 hover:text-foreground hover:decoration-current motion-reduce:transition-none outline-ring focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-offset-2 focus-visible:decoration-current";

/** Names or facts in one line, joined as the language does it: Ana, Ben and 3 more. */
export const InlineList = forwardRef<HTMLElement, InlineListProps>(function InlineList(
  {
    items,
    children,
    type = "and",
    max = Number.POSITIVE_INFINITY,
    more = "text",
    moreLabel = (count) => `${count} more`,
    showMoreLabel = (count) => `Show ${count} more`,
    expanded: expandedProp,
    defaultExpanded = false,
    onExpandedChange,
    locale: ownLocale,
    fallback = null,
    render,
    ...props
  },
  ref,
) {
  const locale = useFormatLocale(ownLocale);
  const [expanded, setExpanded] = useControllableState<boolean, [InlineListChangeDetails]>({
    value: expandedProp,
    defaultValue: defaultExpanded,
    onValueChange: onExpandedChange,
    name: "expanded",
  });

  // It drops false, null and undefined; an empty text is no item either.
  const all = Children.toArray(items ? [...items] : children).filter((item) => item !== "");
  const most = max >= 0 ? Math.floor(max) : all.length;
  // "and 1 more" takes as much room as the one it stands for.
  const cut = !expanded && all.length - most > 1;
  const shown = cut ? all.slice(0, most) : all;
  const rest = all.length - shown.length;

  /** The first of the new items, once the button has been pressed. */
  const goTo = useRef<number | null>(null);
  const firstNew = useRef<HTMLElement | null>(null);
  useIsomorphicLayoutEffect(() => {
    const element = firstNew.current;
    // Whoever keeps `expanded` may take a while to answer. Until then the button is there.
    if (goTo.current === null || !element || rest > 0) return;
    goTo.current = null;
    // The button is gone, and Tab would start again at the top of the page. Unless somebody has gone on
    // to something else meanwhile.
    const { activeElement, body } = element.getRootNode() as Document;
    if (activeElement && activeElement !== body) return;
    const [link] = tabbableIn(element);
    if (link) {
      link.focus({ preventScroll: true });
      return;
    }
    element.tabIndex = -1;
    element.focus({ preventScroll: true });
    element.addEventListener("blur", () => element.removeAttribute("tabindex"), { once: true });
  });

  const element = unwrapElement(render);
  const target = isValidElement(element) ? element.type : undefined;
  const isList = target === "ul" || target === "ol";
  const Item = isList ? "li" : "span";
  const sentence = type === "and" || type === "or" || type === "comma";
  const moreWords = rest > 0 ? moreLabel(rest) : "";
  const words = [...shown.map((item) => wordsOf(item) || "x"), ...(rest > 0 ? [moreWords] : [])];
  const { before, after } = sentence
    ? joints(words, type, locale)
    : { before: "", after: words.map(() => "") };

  const moreNode =
    more === "button" ? (
      <button
        type="button"
        data-slot="inline-list-more"
        aria-label={showMoreLabel(rest)}
        className={moreClasses}
        onClick={(event) => {
          goTo.current = shown.length;
          setExpanded(true, { reason: "trigger-press", event: event.nativeEvent });
        }}
      >
        {moreWords}
      </button>
    ) : (
      <span data-slot="inline-list-more">{moreWords}</span>
    );

  const cells = [...shown, ...(rest > 0 ? [moreNode] : [])].map((node, i, { length }) => {
    const isMore = rest > 0 && i === length - 1;
    const key = !isMore && isValidElement(node) && node.key !== null ? node.key : `glowyx:${i}`;
    return (
      <Item
        key={isMore ? "glowyx:more" : key}
        ref={
          i === goTo.current
            ? (element: HTMLElement | null) => {
                firstNew.current = element;
              }
            : undefined
        }
        data-slot="inline-list-item"
        className={cn(
          "rounded-sm outline-ring focus:outline-(length:--glowyx-ring-width,3px) focus:outline-offset-2",
          sentence ? "list-none" : "relative min-w-0 max-w-full list-none wrap-break-word",
          sentence && isList && "inline",
        )}
        suppressHydrationWarning
      >
        {!sentence && i > 0 && (
          <span
            aria-hidden="true"
            data-slot="inline-list-sign"
            className="absolute inset-y-0 -start-(--glowyx-inline-list-gap,1.375em) flex h-lh w-(--glowyx-inline-list-gap,1.375em) select-none items-center justify-center text-muted-foreground"
          >
            {signs[type]}
          </span>
        )}
        {i === 0 && before}
        {node}
        {after[i]}
        {!sentence && !isList && i < length - 1 && (
          <span data-slot="inline-list-comma" className="sr-only">
            {", "}
          </span>
        )}
      </Item>
    );
  });

  const root = usePart(
    "span",
    "inline-list",
    cn(
      "list-none p-0",
      sentence
        ? "wrap-break-word"
        : // A sign stands in the gap before its item. Before the first item of a line it would stick out at
          // the side, and is cut off there; the rings of links have a little room.
          "relative flex min-w-0 flex-wrap items-baseline gap-x-(--glowyx-inline-list-gap,1.375em) [clip-path:inset(-0.5em_-0.45em)]",
    ),
    {
      ...props,
      render,
      children: cells,
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "data-type": type,
      // Safari takes a list without marks for no list.
      ...(isList && { role: "list" }),
    },
  );
  if (all.length > 0) return root;
  return <>{fallback}</>;
});
