"use client";

import { cn } from "cn";
import { TextWrapIcon } from "lucide-react";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useId,
  useRef,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { Button } from "./button.js";
import { IconToggle } from "./icon-button.js";
import { ScrollBox } from "./scroll-box.js";

export interface CodeFrameOwnProps {
  /** What the code is, such as its file's name: the name of the box while it scrolls. */
  label: string;
  /** How many lines `children` have. */
  lines: number;
  /**
   * Shows so many at first, and a button for the rest. Fewer than three hidden lines aren't worth a
   * button: then all are shown. Default: all.
   */
  maxLines?: number | undefined;
  /** Whether all lines show. */
  open?: boolean | undefined;
  /** Whether they do at the start. Default `false`. */
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Whether long lines go on below, in place of a box that scrolls sideways. */
  wrap?: boolean | undefined;
  /** Whether they do at the start. Default `false`. */
  defaultWrap?: boolean | undefined;
  onWrapChange?: ((wrap: boolean) => void) | undefined;
  /** Shows a button that wraps the lines. Default `false`. */
  wrapToggle?: boolean | undefined;
  /** Buttons beside that one, such as a CopyButton. */
  actions?: ReactNode | undefined;
  /** The name of the button that wraps the lines. Default `"Wrap lines"`. */
  wrapLabel?: string | undefined;
  /** The words of the button that shows the rest. Default: `"Show all 84 lines"`. */
  showLabel?: ((lines: number) => string) | undefined;
  /** The words of the same button once all lines show. Default `"Show less"`. */
  showLessLabel?: string | undefined;
  /**
   * The drawn lines, from a server too. They need the font size and the line height of the frame, whose
   * className sets both: `"text-xs/5"`. On another colour than the page's, set
   * `--glowyx-code-frame-background` for what is behind the buttons.
   */
  children: ReactNode;
}

export type CodeFrameProps = CodeFrameOwnProps &
  Omit<PartProps<"div">, keyof CodeFrameOwnProps | "aria-label">;

/** Fewer hidden lines than this are shown. */
const WORTH = 3;

/** The nearest box around an element that scrolls up and down, or the page. */
function scrollerOf(element: Element): Element | null {
  for (let node = element.parentElement; node; node = node.parentElement) {
    if (
      node.scrollHeight > node.clientHeight &&
      /auto|scroll/.test(getComputedStyle(node).overflowY)
    )
      return node;
  }
  return element.ownerDocument.scrollingElement;
}

type Mark = { getBoundingClientRect: () => DOMRect };

/** The place in the code that stands at the top of what is in sight, as something that can be measured again. */
function topLine(box: HTMLElement): Mark | null {
  const { ownerDocument: page } = box;
  const view = page.defaultView;
  const { top, bottom, left, right } = box.getBoundingClientRect();
  if (!view || (!page.caretPositionFromPoint && !page.caretRangeFromPoint)) return null;
  // Nothing has gone out of sight above, so nothing can jump.
  if (top >= 0) return null;
  const x = Math.min(Math.max(left, 0) + 24, right - 1);
  // A bar that sticks to the top may cover the first ones.
  for (let y = 2; y < Math.min(bottom, view.innerHeight); y += 12) {
    const position = page.caretPositionFromPoint?.(x, y);
    const found = position ?? page.caretRangeFromPoint?.(x, y);
    if (!found) continue;
    const node = "offsetNode" in found ? found.offsetNode : found.startContainer;
    if (!box.contains(node) || node.nodeType !== Node.TEXT_NODE) continue;
    const offset = "offsetNode" in found ? found.offset : found.startOffset;
    const range = page.createRange();
    const length = node.textContent?.length ?? 0;
    range.setStart(node, Math.min(offset, Math.max(0, length - 1)));
    range.setEnd(node, Math.min(offset + 1, length));
    return range;
  }
  return null;
}

/**
 * The part of a code block that needs a script: a box that scrolls, a button that wraps its lines and one
 * that shows the rest of a long text. The lines come drawn, so that a server can do the highlighting.
 */
export const CodeFrame = forwardRef<HTMLDivElement, CodeFrameProps>(function CodeFrame(
  {
    label,
    lines,
    maxLines = Number.POSITIVE_INFINITY,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    wrap: wrapProp,
    defaultWrap = false,
    onWrapChange,
    wrapToggle = false,
    actions,
    wrapLabel = "Wrap lines",
    showLabel = (all) => `Show all ${all} lines`,
    showLessLabel = "Show less",
    style,
    children,
    ...props
  },
  ref,
) {
  const id = useId();
  const box = useRef<HTMLElement>(null);
  const button = useRef<HTMLElement>(null);
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onValueChange: onOpenChange,
    name: "open",
  });
  const [wrap, setWrap] = useControllableState({
    value: wrapProp,
    defaultValue: defaultWrap,
    onValueChange: onWrapChange,
    name: "wrap",
  });
  const shown = Math.max(1, maxLines);
  const folds = lines - shown >= WORTH;
  const folded = folds && !open;

  /** What has to stay where it is on the screen while the lines change, and where that is. */
  const kept = useRef<{ mark: Mark; top: number } | null>(null);
  const keep = (mark: Mark | null) => {
    kept.current = mark && { mark, top: mark.getBoundingClientRect().top };
  };
  useIsomorphicLayoutEffect(() => {
    if (folded && box.current) box.current.scrollTop = 0;
  }, [folded]);
  // After every render: an owner may have said no, and then the place mustn't wait for another change.
  useIsomorphicLayoutEffect(() => {
    if (!kept.current || !box.current) return;
    const { mark, top } = kept.current;
    kept.current = null;
    const moved = mark.getBoundingClientRect().top - top;
    if (moved)
      scrollerOf(box.current)?.scrollBy({ top: moved, behavior: "instant" as ScrollBehavior });
  });

  const hasActions = actions != null && actions !== false;

  return usePart(
    "div",
    "code-frame",
    "group/code-frame relative min-w-0 font-mono text-[0.8125rem]/6 [direction:ltr]",
    {
      ...props,
      style: { ...style, "--glowyx-code-frame-lines": shown } as CSSProperties,
      children: (
        <>
          <ScrollBox
            ref={box}
            id={id}
            label={label}
            data-slot="code-frame-box"
            className={cn(
              folded && [
                // Worked out from the lines and not measured, so a server draws it as it stays.
                "max-h-[calc(var(--glowyx-code-frame-lines)*1lh+0.75rem)] overflow-y-hidden",
                // Nobody can press the button then.
                "[@media(scripting:none)]:overflow-y-auto",
              ],
            )}
            // What is hidden is only out of sight. When the browser's search finds something in it, or the
            // focus goes to a link in it, the browser scrolls there, and then the rest is wanted.
            onScroll={(event) => {
              if (folded && event.currentTarget.scrollTop > 0) setOpen(true);
            }}
          >
            <div
              data-slot="code-frame-lines"
              className={cn(
                "py-3 ps-4",
                // The end of a line can be brought out from under the buttons.
                wrapToggle || hasActions ? "pe-14" : "pe-4",
                wrapToggle && hasActions && "pe-24",
                "[&_pre]:m-0 [&_pre]:bg-transparent [&_pre]:p-0 [&_pre]:[font:inherit] [&_code]:[font:inherit]",
                wrap
                  ? "wrap-anywhere whitespace-pre-wrap [&_pre]:whitespace-pre-wrap"
                  : "w-max min-w-full whitespace-pre [&_pre]:whitespace-pre",
                "print:w-auto print:whitespace-pre-wrap",
                // The last lines fade out. On the lines themselves, so that it is right on every colour and
                // leaves the scrollbar alone.
                folded &&
                  "[mask-image:linear-gradient(#000_calc(var(--glowyx-code-frame-lines)*1lh-1.25rem),#0000_calc(var(--glowyx-code-frame-lines)*1lh+0.75rem))] print:[mask-image:none] [@media(scripting:none)]:[mask-image:none]",
              )}
            >
              {children}
            </div>
          </ScrollBox>
          {(wrapToggle || hasActions) && (
            <div
              data-slot="code-frame-actions"
              // Lines scroll by behind it. A frame of another colour says which.
              className="absolute end-2 top-2 flex gap-1 rounded-lg bg-(--glowyx-code-frame-background,var(--background)) font-sans print:hidden"
            >
              {wrapToggle && (
                <IconToggle
                  label={wrapLabel}
                  size="sm"
                  shape="square"
                  pressed={wrap}
                  onPressedChange={(next) => {
                    if (box.current) keep(topLine(box.current));
                    setWrap(next);
                  }}
                >
                  <TextWrapIcon />
                </IconToggle>
              )}
              {actions}
            </div>
          )}
          {folds && (
            <div
              data-slot="code-frame-more"
              className="flex justify-center p-2 font-sans print:hidden [@media(scripting:none)]:hidden"
            >
              <Button
                ref={button}
                variant="secondary"
                size="sm"
                aria-expanded={open}
                aria-controls={id}
                onClick={() => {
                  // Going up, the page would else run away under the pointer.
                  if (open) keep(button.current);
                  setOpen(!open);
                }}
              >
                {open ? showLessLabel : showLabel(lines)}
              </Button>
            </div>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "data-folded": folded ? "" : undefined,
      "data-wrap": wrap ? "" : undefined,
    },
  );
});
