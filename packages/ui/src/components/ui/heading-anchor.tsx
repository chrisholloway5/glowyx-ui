"use client";

import { cn } from "cn";
import { HashIcon, LinkIcon } from "lucide-react";
import {
  Children,
  type CSSProperties,
  forwardRef,
  isValidElement,
  type ReactNode,
  useEffect,
  useId,
  useRef,
} from "react";
import { headingId } from "../../lib/heading-id.js";
import { textClasses } from "../../lib/type-classes.js";
import { unwrapElement } from "../../lib/unwrap-element.js";
import { CopyButton } from "./copy-button.js";
import { Heading, type HeadingProps } from "./heading.js";
import { IconButton } from "./icon-button.js";

export interface AnchorHeadingOwnProps {
  /** Its address on the page. Default: `headingId()` of its words. Needed where it has none, such as a logo. */
  id?: string | undefined;
  /** The sign beside it: a hash, a link, or none, and then it only has an address. Default `"hash"`. */
  mark?: "hash" | "link" | "none" | undefined;
  /**
   * Where the sign stands: behind the last word, or in the margin before the first one. In windows under
   * 768px, which have no margin, it is always behind. Default `"end"`.
   */
  markSide?: "start" | "end" | undefined;
  /** What a press does: copies the whole address, or goes to the heading as a link does. Default `"copy"`. */
  action?: "copy" | "go" | undefined;
  /** What the sign is for, with `action="copy"`. Default `"Copy link to this section"`. */
  copyLabel?: string | undefined;
  /** What it says once the address is on the clipboard. Default `"Copied"`. */
  copiedLabel?: string | undefined;
  /** What it says when the browser refuses. The page then goes to the heading. Default `"Not copied"`. */
  errorLabel?: string | undefined;
  /** What the sign is for, with `action="go"`. Default `"Link to this section"`. */
  goLabel?: string | undefined;
}

export type AnchorHeadingProps = AnchorHeadingOwnProps & Omit<HeadingProps, "id" | "lines">;

const sizes = {
  1: "title-xl",
  2: "title-lg",
  3: "title-md",
  4: "title-sm",
  5: "title-sm",
  6: "title-sm",
} as const satisfies Record<number, HeadingProps["size"]>;

/** Room for the sign behind the last word, so that it never starts a line of its own. */
const rooms = {
  end: { center: "px-8", other: "pe-8" },
  start: { center: "px-8 md:px-0", other: "pe-8 md:pe-0" },
};

const button = [
  "absolute start-1 top-0 -translate-y-1/2",
  "text-muted-foreground transition-[opacity,color] duration-150 hover:bg-transparent hover:text-primary motion-reduce:transition-none",
  // A finger can't rest on a heading to see what is there.
  "opacity-0 focus-visible:opacity-100 group-hover/anchor-heading:opacity-100 data-copied:opacity-100 data-failed:opacity-100 pointer-coarse:opacity-100",
].join(" ");

/** The words of a heading, as far as they can be seen here: not what a component in it will write. */
function wordsOf(given: ReactNode): string {
  const node = unwrapElement(given);
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(wordsOf).join("");
  if (!isValidElement<{ children?: ReactNode; "aria-hidden"?: unknown }>(node)) return "";
  if (node.type === "br") return " ";
  return String(node.props["aria-hidden"]) === "true" ? "" : wordsOf(node.props.children);
}

const isEmpty = (node: ReactNode) =>
  Children.toArray(node).every((child) => typeof child === "string" && child.trim() === "");

const hashOf = (id: string) => `#${encodeURIComponent(id)}`;

/** The address of the page as it is, with the heading's own in place of any other. */
function addressOf(id: string): string {
  const url = new URL(location.href);
  url.hash = hashOf(id);
  return url.href;
}

/** Puts it into the address bar. That makes no jump, and no entry for the Back button. */
function show(address: string) {
  // Next.js takes a change with its own mark for one of its own, and would later write the old address over it.
  const state: Record<string, unknown> | null = history.state && { ...history.state };
  if (state) delete state.__NA;
  try {
    history.replaceState(state, "", address);
  } catch {
    // Safari allows only so many in a minute, and a sandboxed frame none. The copy is made all the same.
  }
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const told = new Set<string>();

/** Says something once, while an app is being made. */
function warn(message: string) {
  if (told.has(message)) return;
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  told.add(message);
  console.warn(`Glowyx UI: ${message}`);
}

/**
 * A heading with an address of its own, and a button beside it that copies the link. The button isn't in
 * the heading, whose name stays its words alone. `className` and `style` go to the row of both, the ref and
 * every other prop to the heading.
 */
export const AnchorHeading = forwardRef<HTMLElement, AnchorHeadingProps>(function AnchorHeading(
  {
    id,
    mark = "hash",
    markSide = "end",
    action = "copy",
    copyLabel = "Copy link to this section",
    copiedLabel,
    errorLabel,
    goLabel = "Link to this section",
    level = 2,
    size = sizes[level],
    weight,
    align,
    wrap = "balance",
    trim = false,
    className,
    style,
    ...props
  },
  ref,
) {
  const signId = useId();
  const row = useRef<HTMLDivElement>(null);
  const { render, children } = props;
  const inside = isValidElement<{ children?: ReactNode }>(render)
    ? render.props.children
    : undefined;
  const words = wordsOf(children ?? inside).trim();
  const anchor = id || (words ? headingId(words) : undefined);

  const isDrawn =
    typeof render === "function" ||
    !isEmpty(children ?? inside) ||
    props.dangerouslySetInnerHTML !== undefined;

  useEffect(() => {
    if (!isDrawn) return;
    if (!anchor) {
      warn("an AnchorHeading has no words that it could make an address of. Give it an `id`.");
      return;
    }
    const first = document.getElementById(anchor);
    if (first && !row.current?.contains(first)) {
      warn(
        `two things on this page have the id "${anchor}", and a link leads to the first. Give the AnchorHeading an \`id\`, such as \`headingId(text, taken)\` with one Set for the page.`,
      );
    }
  }, [anchor, isDrawn]);

  const heading = (
    <Heading
      ref={ref}
      {...{ level, size, weight, wrap }}
      {...props}
      id={anchor}
      // In the line with the sign, which so stands behind the last word.
      className="inline scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+1rem)]"
    />
  );
  if (!isDrawn) return heading;

  const shared = {
    id: signId,
    // The words of the button, then those of the heading.
    "aria-labelledby": anchor && `${signId} ${anchor}`,
    className: cn(button, markSide === "start" && "md:start-0 md:top-1/2"),
    size: "xs",
  } as const;
  const hasSign = mark !== "none" && anchor !== undefined;
  const Sign = mark === "link" ? LinkIcon : HashIcon;

  return (
    <div
      ref={row}
      data-slot="anchor-heading"
      data-mark={mark}
      data-mark-side={markSide}
      className={cn(
        "group/anchor-heading relative min-w-0 [font-family:var(--glowyx-font-heading,var(--font-heading,inherit))]",
        textClasses({ size, weight, align, wrap, trim }),
        hasSign && rooms[markSide][align === "center" ? "center" : "other"],
        className,
      )}
      style={style as CSSProperties | undefined}
    >
      {heading}
      {hasSign && (
        // A point at half the height of a capital: without a width it always fits behind the word before it,
        // and without a height it makes no line higher.
        <span
          data-slot="anchor-heading-sign"
          className={cn(
            "relative inline-block size-0 align-[0.35em] print:hidden",
            markSide === "start" && "md:absolute md:end-full md:top-0 md:h-[1lh] md:w-7",
            // The row then begins at the top of the capitals, where the browser can do that.
            markSide === "start" &&
              trim &&
              "md:supports-[text-box:trim-both_cap_alphabetic]:h-[1cap]",
          )}
        >
          {action === "go" ? (
            <IconButton {...shared} label={goLabel} render={<a href={hashOf(anchor)} />}>
              <Sign aria-hidden="true" />
            </IconButton>
          ) : (
            <CopyButton
              {...shared}
              value={() => addressOf(anchor)}
              label={copyLabel}
              copiedLabel={copiedLabel}
              errorLabel={errorLabel}
              shape="link"
              onCopied={show}
              onCopyError={() => location.assign(hashOf(anchor))}
            >
              {mark === "hash" ? <Sign aria-hidden="true" /> : undefined}
            </CopyButton>
          )}
        </span>
      )}
    </div>
  );
});
