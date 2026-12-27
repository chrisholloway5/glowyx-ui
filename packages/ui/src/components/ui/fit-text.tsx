"use client";

import { cn } from "cn";
import {
  Children,
  type CSSProperties,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactNode,
  useSyncExternalStore,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type UseTextFitOptions, useTextFit } from "../../hooks/use-text-fit.js";
import { scriptRoom, type TextLook, textClasses } from "../../lib/type-classes.js";
import { unwrapElement } from "../../lib/unwrap-element.js";

export interface FitTextOwnProps {
  /**
   * What the text fills: the `"width"` of the place it is in, on one line; or a `"box"`, on as many
   * lines as make it largest. A box needs a height of its own. Default `"width"`.
   */
  by?: "width" | "box" | undefined;
  /**
   * The smallest size, in px at the browser's normal text size. A text that is too long even then
   * wraps. Default 16, and 12 without `grow`.
   */
  min?: number | undefined;
  /**
   * The largest size, in the same px. Default 160; without `grow` it is the size of the text around it.
   */
  max?: number | undefined;
  /** With `by="box"`: at most so many lines. Default: as many as it takes. */
  lines?: number | undefined;
  /** `false` keeps the size of the text around it and only shrinks what is too long. Default `true`. */
  grow?: boolean | undefined;
  /**
   * Fits each line by itself, as on a poster. A line is a child, or what stands between two line breaks
   * of a text. For `by="width"`. Default `false`.
   */
  eachLine?: boolean | undefined;
  /** Where the text stands when it doesn't fill the place. Default `"start"`. */
  align?: "start" | "center" | undefined;
  /** Default: the weight of headings, and without `grow` that of the text around it. */
  weight?: TextLook["weight"] | undefined;
  /** The colour. Default: that of the text around it. */
  tone?: TextLook["tone"] | undefined;
}

export type FitTextProps = FitTextOwnProps & Omit<PartProps<"div">, keyof FitTextOwnProps>;

const subscribeToNothing = () => () => {};
const onServer = () => false;
const canFitText = () => typeof CSS !== "undefined" && !!CSS.supports?.("text-fit", "grow");

/** The words of a node, as far as they can be read from here. */
function wordsOf(given: ReactNode): string {
  const node = unwrapElement(given);
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(wordsOf).join("");
  return isValidElement<{ children?: ReactNode }>(node) ? wordsOf(node.props.children) : "";
}

/** The lines of a poster: every child, and every line of a text. */
function linesIn(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((child) =>
    typeof child === "string"
      ? child.split("\n").filter((line) => line.trim())
      : isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
        ? linesIn(child.props.children)
        : child === ""
          ? []
          : [child],
  );
}

interface FittedProps extends Pick<UseTextFitOptions, "min" | "max" | "lines" | "by"> {
  className: string;
  children: ReactNode;
}

/** One text, or one line of a poster. The element around it is the place it has to fill. */
function Fitted({ className, children, min: asked = 16, max, by, lines }: FittedProps) {
  const oneLine = by === "width";
  const native = useSyncExternalStore(subscribeToNothing, canFitText, onServer);
  // How far a text grows is a plain number only between two sizes that are known.
  const byBrowser = oneLine && typeof max === "number";
  const min = byBrowser ? Math.min(asked, max) : asked;
  const { ref, fontSize, fits, size } = useTextFit({
    min,
    max,
    by,
    lines,
    fluid: true,
    text: wordsOf(children),
    disabled: byBrowser && native,
  });
  const most = byBrowser ? `${(max / min) * 100}%` : undefined;

  return (
    <span
      ref={ref}
      data-slot="fit-text-line"
      data-wraps={fits ? undefined : ""}
      className={cn(
        "block min-w-0 wrap-break-word",
        "text-[length:var(--glowyx-fit-text-size)]",
        // Where the browser does it by itself, the text starts at the smallest size and grows from there.
        byBrowser &&
          "supports-[text-fit:grow]:text-[length:var(--glowyx-fit-text-min)] supports-[text-fit:grow]:[text-fit:grow_consistent_var(--glowyx-fit-text-most)]",
        // On Linux, Chrome rounds the width of each letter to whole pixels. A text with letter spacing then
        // misses the width it was to grow to, and its line stays as low as the smallest size, so the large
        // letters lie on what is below. This asks for exact widths.
        byBrowser && "supports-[text-fit:grow]:[text-rendering:geometricPrecision]",
        // Not before it is measured: a first guess that is too large still wraps then.
        oneLine && size !== null && fits && "whitespace-nowrap",
        className,
      )}
      style={
        {
          "--glowyx-fit-text-size": fontSize,
          "--glowyx-fit-text-min": byBrowser ? `${min / 16}rem` : undefined,
          "--glowyx-fit-text-most": most,
        } as CSSProperties
      }
    >
      {children}
    </span>
  );
}

/**
 * Sizes a headline, a name or a number so that it just fills its width or its box. It fills the width
 * it is given, so in a row it needs a class such as `flex-1`.
 */
export const FitText = forwardRef<HTMLElement, FitTextProps>(function FitText(
  {
    by = "width",
    grow = true,
    min = grow ? 16 : 12,
    max,
    lines,
    eachLine = false,
    align = "start",
    weight,
    tone,
    children,
    ...props
  },
  ref,
) {
  const inBox = by === "box" && !eachLine;
  const texts = eachLine ? linesIn(children) : wordsOrNodes(children);
  const root = usePart(
    "div",
    "fit-text",
    cn(
      // A container, so that the size can be a part of its width and follow it without a script.
      "@container min-w-0 w-full",
      grow
        ? "[font-family:var(--font-heading,inherit)] tracking-[calc(-0.025em*var(--glowyx-text-tracking,1))]"
        : "leading-[calc(1.2+var(--glowyx-text-leading-extra,0))]",
      grow &&
        // Under a very large line the next one starts sooner than its own size makes room for.
        (eachLine
          ? "leading-[calc(1.12+var(--glowyx-text-leading-extra,var(--glowyx-script-room,0)))]"
          : "leading-[calc(1.05+var(--glowyx-text-leading-extra,var(--glowyx-script-room,0)))]"),
      grow && scriptRoom,
      grow && !weight && "font-[number:var(--glowyx-heading-weight,650)]",
      inBox && "flex h-full min-h-0 flex-col justify-center",
      textClasses({ weight, tone, align }),
    ),
    {
      ...props,
      children: texts.map((text, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the lines of a poster have no other name.
        <Fragment key={i}>
          {/* For what reads or copies the text as one. */}
          {i > 0 && " "}
          <Fitted
            className={align === "center" ? "text-center" : "text-start"}
            min={min}
            max={max ?? (grow ? 160 : "inherit")}
            by={inBox ? "box" : "width"}
            lines={inBox ? lines : undefined}
          >
            {text}
          </Fitted>
        </Fragment>
      )),
    },
    ref,
    { "data-by": inBox ? "box" : "width", "data-align": align },
  );
  return texts.length === 0 ? null : root;
});

/** The children as one text, or nothing when there is none. */
function wordsOrNodes(children: ReactNode): ReactNode[] {
  const some = Children.toArray(children).some((child) => child !== "");
  return some ? [children] : [];
}
