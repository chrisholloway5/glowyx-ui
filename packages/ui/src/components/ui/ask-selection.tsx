"use client";

import { cn } from "cn";
import { XIcon } from "lucide-react";
import {
  createContext,
  type FocusEvent,
  forwardRef,
  isValidElement,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useHotkey } from "../../hooks/use-hotkey.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { handFocusOn } from "../../lib/hand-focus-on.js";
import { hotkeyAria, isApple, isEditable } from "../../lib/hotkey.js";
import { type MarkedText, markedIn, placeByMarked } from "../../lib/marked-text.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { IconButton } from "./icon-button.js";
import { Spinner } from "./spinner.js";
import { Toolbar, ToolbarButton, type ToolbarButtonProps } from "./toolbar.js";

/** Moves the focus into the bar. */
const KEYS = "mod+j";
/** How long the last change by a key or a finger is ago when the marking counts as done, in milliseconds. */
const QUIET = 250;

export interface AskSelectionDetails extends MarkedText {
  /** Leaves the bar where it is after this action, as for one that shows a tick. */
  keepOpen: () => void;
  /** Takes the bar away: after such a tick, or for tools of your own. */
  close: () => void;
}

export interface AskSelectionActionOwnProps {
  /** What `onAction` gets. */
  value: string;
  /** What it says: a short word, such as `"Quote"`. */
  label: string;
  /** Stands before the word. */
  icon?: ReactNode | undefined;
}

export type AskSelectionActionProps = AskSelectionActionOwnProps &
  Omit<ToolbarButtonProps, keyof AskSelectionActionOwnProps | "children">;

export interface AskSelectionOwnProps {
  /**
   * What can be done with the words: a list, or AskSelectionActions and other tools of a Toolbar. A
   * function gets the words, for tools that `onAction` doesn't hear of, such as the items of a menu.
   */
  actions:
    | readonly AskSelectionActionOwnProps[]
    | ReactNode
    | ((details: AskSelectionDetails) => ReactNode);
  /**
   * Called with the `value` of the action that was pressed, and with the words. The bar goes afterwards,
   * or once a promise that it returns has settled.
   */
  onAction?: ((value: string, details: AskSelectionDetails) => unknown) | undefined;
  /** How many characters have to be marked at least. Default `2`. */
  minLength?: number | undefined;
  /** Leaves what is marked alone. Default `false`. */
  disabled?: boolean | undefined;
  /**
   * The side of the words on which the bar stands where there is room. After marking with a finger it is
   * below, since the phone's own menu is above. Default `"top"`.
   */
  side?: "top" | "bottom" | undefined;
  /** A bar 30 or 36px high. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Names the bar for screen readers. Default `"Selected text"`. */
  label?: string | undefined;
  /**
   * What is announced when words were marked by keyboard. `keys` is `"Control J"`, or `"Command J"` on a
   * Mac. Default: "Actions for the selected text: press Control J".
   */
  hintLabel?: ((keys: string) => string) | undefined;
}
export type AskSelectionProps = AskSelectionOwnProps &
  Omit<PartProps<"div">, keyof AskSelectionOwnProps>;

type Way = "mouse" | "touch" | "keys";

/** What is marked, and whether the bar shows for it. */
interface Marked extends MarkedText {
  way: Way;
  /** The range as the browser reads it. When it says something else, the words have been replaced. */
  words: string;
  isShown: boolean;
}

interface Bar {
  /** The action that is at work, or `null`. */
  busy: string | null;
  run: (value: string) => void;
}
const BarContext = createContext<Bar | null>(null);

const styles = "@keyframes glowyx-ask-selection-in{from{opacity:0;translate:0 2px}}";

const isAction = (action: unknown): action is AskSelectionActionOwnProps =>
  typeof action === "object" && action !== null && !isValidElement(action) && "value" in action;

const edgesOf = ({ anchorNode, anchorOffset, focusNode, focusOffset }: Selection) => [
  anchorNode,
  anchorOffset,
  focusNode,
  focusOffset,
];

/** Whether something is in a popup or a dialog that lies over an area. */
function isOver(area: Element, node: Element): boolean {
  const layer = node.closest("[data-base-ui-portal],dialog,[role=dialog],[role=alertdialog]");
  return layer !== null && !layer.contains(area);
}

/** Whether one of the tools has a menu or a popup open. */
const hasOpened = (bar: Element) => bar.querySelector("[aria-expanded=true]") !== null;

const isPromise = (answer: unknown) =>
  typeof (answer as PromiseLike<unknown> | undefined)?.then === "function";

/**
 * An area whose words can be marked for more than copying: a small bar appears beside them. It goes round
 * a conversation or an article.
 */
export const AskSelection = forwardRef<HTMLElement, AskSelectionProps>(function AskSelection(
  {
    actions,
    onAction,
    minLength = 2,
    disabled = false,
    side = "top",
    size = "md",
    label = "Selected text",
    hintLabel = (keys) => `Actions for the selected text: press ${keys}`,
    children,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  /** Has no size. The bar is placed from here, and what is marked ends before it. */
  const origin = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [marked, setMarked] = useState<Marked | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const { announce, region } = useAnnounce();
  const isShown = !disabled && marked !== null && marked.isShown;

  /** The selection when it was last read. Only another one is looked at. */
  const known = useRef<readonly unknown[] | null>(null);
  /** What had the focus before the bar. */
  const before = useRef<HTMLElement | null>(null);
  const goesIn = useRef(false);

  const isKnown = useStableCallback(
    (selection: Selection) =>
      known.current !== null &&
      edgesOf(selection).every((edge, at) => edge === known.current?.[at]),
  );

  const read = useStableCallback((way: Way) => {
    const area = root.current;
    const selection = area?.ownerDocument.getSelection();
    if (!area || !selection || (!selection.isCollapsed && isKnown(selection))) return;
    known.current = selection.isCollapsed ? null : edgesOf(selection);
    const found = markedIn(area, selection, minLength);
    if (found && origin.current && found.range.intersectsNode(origin.current)) {
      found.range.setEndBefore(origin.current);
    }
    setMarked(found && { ...found, way, words: found.range.toString(), isShown: true });
    if (!found || way !== "keys") return;
    announce(hintLabel(isApple() ? "Command J" : "Control J"));
  });

  const forget = useStableCallback(() => {
    known.current = null;
    setMarked(null);
    announce("");
  });

  /** Marks the words again. Safari takes the selection away when a button gets the focus. */
  const markAgain = useStableCallback(() => {
    const selection = root.current?.ownerDocument.getSelection();
    if (!marked || !selection?.isCollapsed) return;
    selection.removeAllRanges();
    selection.addRange(marked.range);
    known.current = edgesOf(selection);
  });

  /** Gives the focus back to where it was before the bar. */
  const leave = useStableCallback((keepsMarked: boolean) => {
    const page = bar.current?.ownerDocument;
    if (!page || !bar.current?.contains(page.activeElement)) return;
    if (before.current?.isConnected) before.current.focus({ preventScroll: true });
    else (page.activeElement as HTMLElement).blur();
    if (keepsMarked && !isEditable(page.activeElement)) markAgain();
  });

  /** The words stay marked, and the keys still open the bar for them. */
  const close = useStableCallback((which: Marked, keepsMarked?: boolean) => {
    if (which !== marked) return;
    leave(keepsMarked ?? true);
    setMarked({ ...which, isShown: false });
    announce("");
  });

  const place = useStableCallback(() => {
    const element = bar.current;
    const area = root.current;
    if (!marked || !element || !area || !origin.current) return;
    if (marked.range.toString() !== marked.words) {
      leave(false);
      forget();
      return;
    }
    const isTouch = marked.way === "touch";
    const find = () =>
      placeByMarked(
        marked.range,
        area,
        { width: element.offsetWidth, height: element.offsetHeight },
        isTouch ? "bottom" : side,
        // Clear of the handles.
        isTouch ? 12 : 8,
      );
    let spot = find();
    // The room changes when a phone is turned.
    if (spot && element.style.maxWidth !== `${spot.room}px`) {
      element.style.maxWidth = `${spot.room}px`;
      spot = find();
    }
    if (!spot) {
      // The words are out of view. Without a place the focus would be lost.
      if (!element.contains(element.ownerDocument.activeElement)) {
        element.style.visibility = "hidden";
        // What can't be seen mustn't make the page wider.
        origin.current.style.overflow = "clip";
      }
      return;
    }
    const { left, top } = origin.current.getBoundingClientRect();
    element.style.transform = `translate(${spot.x - left}px,${spot.y - top}px)`;
    element.style.visibility = "";
    origin.current.style.overflow = "";
    element.dataset.side = spot.side;
  });

  const focusFirst = useStableCallback(() => {
    bar.current
      ?.querySelector<HTMLElement>("[data-toolbar-item]:not(:disabled)")
      ?.focus({ preventScroll: true });
  });

  const detailsOf = (which: Marked): AskSelectionDetails => ({
    text: which.text,
    range: which.range,
    messageId: which.messageId,
    keepOpen: () => {},
    close: () => close(which),
  });

  const run = useStableCallback((value: string) => {
    if (!marked || busy !== null) return;
    let stays = false;
    const keepOpen = () => {
      stays = true;
    };
    const isMarked = () => root.current?.ownerDocument.getSelection()?.isCollapsed === false;
    const wasMarked = isMarked();
    const finish = () => {
      // An action that took the selection away itself doesn't get it back.
      if (!stays) close(marked, !wasMarked || isMarked());
    };
    const answer = onAction?.(value, { ...detailsOf(marked), keepOpen });
    if (!isPromise(answer)) {
      finish();
      return;
    }
    setBusy(value);
    void Promise.resolve(answer)
      .then(finish)
      .finally(() => setBusy(null));
  });
  const context = useMemo(() => ({ busy, run }), [busy, run]);

  /** Whether something is in the bar, or in what one of its tools has opened. */
  const isInBar = useStableCallback((node: Element | null) => {
    if (!node || !bar.current || !root.current) return false;
    return bar.current.contains(node) || (hasOpened(bar.current) && isOver(root.current, node));
  });

  const onEscape = useStableCallback((event: KeyboardEvent) => {
    const area = root.current;
    if (!isShown || event.isComposing || !area || !bar.current || hasOpened(bar.current)) return;
    const focused = area.ownerDocument.activeElement;
    if (focused && isOver(area, focused)) return;
    // Else a dialog around it would close as well.
    event.preventDefault();
    event.stopPropagation();
    close(marked);
  });

  // Nobody listens meanwhile, so the words may no longer be marked afterwards.
  if (disabled && marked) setMarked(null);
  useEffect(() => {
    if (disabled) known.current = null;
    const page = disabled ? undefined : root.current?.ownerDocument;
    if (!page) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let way: Way = "mouse";
    /** From the press until what it marked has been read. */
    let isDown = false;
    /** Whether the last press was in the bar. On a phone that takes the selection away. */
    let isInside = false;
    const later = (ms: number) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        isDown = false;
        read(way);
      }, ms);
    };

    const onPointerDown = (event: PointerEvent) => {
      way = event.pointerType === "mouse" ? "mouse" : "touch";
      isInside = isInBar(event.target as Element);
      isDown = !isInside;
      if (isDown) clearTimeout(timer);
    };
    const onPointerUp = () => {
      // A press on what is marked takes the selection away only after this.
      if (isDown) later(0);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      way = "keys";
      isInside = false;
      if (event.key === "Escape") onEscape(event);
    };
    const onSelectionChange = () => {
      const selection = page.getSelection();
      if (!selection || isKnown(selection)) return;
      if (bar.current && (isInside || isInBar(page.activeElement))) return;
      forget();
      if (isDown) return;
      clearTimeout(timer);
      if (!selection.isCollapsed) later(QUIET);
    };

    page.addEventListener("pointerdown", onPointerDown, true);
    page.addEventListener("pointerup", onPointerUp, true);
    page.addEventListener("pointercancel", onPointerUp, true);
    page.addEventListener("keydown", onKeyDown, true);
    page.addEventListener("selectionchange", onSelectionChange);
    return () => {
      clearTimeout(timer);
      page.removeEventListener("pointerdown", onPointerDown, true);
      page.removeEventListener("pointerup", onPointerUp, true);
      page.removeEventListener("pointercancel", onPointerUp, true);
      page.removeEventListener("keydown", onKeyDown, true);
      page.removeEventListener("selectionchange", onSelectionChange);
    };
  }, [disabled, read, forget, isKnown, isInBar, onEscape]);

  useIsomorphicLayoutEffect(() => {
    const area = root.current;
    const view = area?.ownerDocument.defaultView;
    if (!isShown || !area || !view || !bar.current) return;
    place();
    let frame = 0;
    const again = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    };
    const sizes = new ResizeObserver(again);
    sizes.observe(area);
    sizes.observe(bar.current);
    const changes = new MutationObserver(again);
    changes.observe(area, { childList: true, characterData: true, subtree: true });
    // Capture: what scrolls may be anything around the words.
    view.addEventListener("scroll", again, { capture: true, passive: true });
    view.addEventListener("resize", again);
    if (goesIn.current) focusFirst();
    goesIn.current = false;
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      changes.disconnect();
      view.removeEventListener("scroll", again, { capture: true });
      view.removeEventListener("resize", again);
    };
  }, [isShown, place, focusFirst]);

  useHotkey(
    KEYS,
    () => {
      if (isShown) focusFirst();
      else if (marked) {
        goesIn.current = true;
        setMarked({ ...marked, isShown: true });
      }
    },
    { enabled: !disabled && marked !== null, inDialogs: true },
  );

  return usePart(
    "div",
    "ask-selection",
    "relative",
    {
      ...props,
      children: (
        <>
          {children}
          <div
            ref={origin}
            data-slot="ask-selection-place"
            // Physical sides: left-0. The bar is moved from there by what the browser has measured.
            className="absolute top-0 left-0 z-50 size-0 select-none print:hidden"
          >
            {isShown && (
              <BarContext.Provider value={context}>
                <Toolbar
                  ref={bar}
                  data-slot="ask-selection-bar"
                  label={label}
                  variant="floating"
                  size="sm"
                  keepSelection
                  disabled={busy !== null}
                  aria-keyshortcuts={hotkeyAria(KEYS)}
                  className={cn(
                    // Physical sides: left-0. Else it would end at that point from right to left.
                    "absolute top-0 left-0 w-max max-w-none animate-[glowyx-ask-selection-in_100ms_ease-out] motion-reduce:animate-none",
                    size === "sm" ? "p-0" : "p-[3px]",
                  )}
                  onFocus={(event: FocusEvent<HTMLElement>) => {
                    const from = event.relatedTarget as HTMLElement | null;
                    if (!event.currentTarget.contains(from)) before.current = from;
                    markAgain();
                  }}
                >
                  {typeof actions === "function"
                    ? actions(detailsOf(marked))
                    : Array.isArray(actions)
                      ? actions.map((action) =>
                          isAction(action) ? (
                            <AskSelectionAction key={action.value} {...action} />
                          ) : (
                            action
                          ),
                        )
                      : (actions as ReactNode)}
                </Toolbar>
              </BarContext.Provider>
            )}
          </div>
          {region}
          {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
          <style {...{ href: "glowyx-ask-selection", precedence: "default" }}>{styles}</style>
        </>
      ),
    },
    ref,
  );
});

/** Something to do with the words. It belongs into the `actions` of an AskSelection. */
export const AskSelectionAction = forwardRef<HTMLElement, AskSelectionActionProps>(
  function AskSelectionAction({ value, label, icon, onClick, className, ...props }, ref) {
    const bar = useContext(BarContext);
    if (!bar) throw new Error("Glowyx UI: AskSelectionAction must be used inside an AskSelection.");
    const isBusy = bar.busy === value;
    return (
      <ToolbarButton
        ref={ref}
        data-slot="ask-selection-action"
        aria-busy={isBusy || undefined}
        className={mergeClassName(
          "relative not-first:before:absolute not-first:before:inset-y-1.5 not-first:before:-start-[1.5px] not-first:before:border-border not-first:before:border-s",
          className,
        )}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) bar.run(value);
        }}
        {...props}
      >
        {isBusy ? <Spinner decorative /> : icon}
        {label}
      </ToolbarButton>
    );
  },
);

export interface PromptQuoteOwnProps {
  /** The words that are quoted. */
  text: string;
  /** Whose they are, or where they stand: `"Assistant"`. */
  from?: ReactNode | undefined;
  /** Goes to where the words stand. It makes the quote a button. */
  onJump?: (() => void) | undefined;
  /** Adds a cross that takes the quote away. It works for as long as a returned promise does. */
  onRemove?: (() => unknown) | undefined;
  /** Letters of 12 or 13px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The name of the button that goes to the words. Default `"Go to the quoted words"`. */
  jumpLabel?: string | undefined;
  /** The name of the cross. Default `"Remove quote"`. */
  removeLabel?: string | undefined;
}
export type PromptQuoteProps = PromptQuoteOwnProps &
  Omit<PartProps<"div">, keyof PromptQuoteOwnProps | "children">;

/** Two lines of what somebody quotes, above the text of a prompt or in a message that was sent. */
export const PromptQuote = forwardRef<HTMLElement, PromptQuoteProps>(function PromptQuote(
  {
    text,
    from,
    onJump,
    onRemove,
    size = "md",
    jumpLabel = "Go to the quoted words",
    removeLabel = "Remove quote",
    ...props
  },
  forwardedRef,
) {
  const box = useRef<HTMLElement>(null);
  const ref = useMergedRefs(box, forwardedRef);
  const [removes, setRemoves] = useState(false);
  useIsomorphicLayoutEffect(() => {
    const element = (box as RefObject<HTMLElement | null>).current;
    if (element) return () => handFocusOn(element);
  }, []);

  return usePart(
    "div",
    "prompt-quote",
    cn(
      "relative flex w-full min-w-0 items-start gap-1.5 border-primary border-s-2 ps-2.5 text-start",
      size === "sm" ? "text-xs/4" : "text-[0.8125rem]/4.5",
    ),
    {
      ...props,
      children: (
        <>
          <div data-slot="prompt-quote-body" className="min-w-0 flex-1">
            {from != null && (
              <div data-slot="prompt-quote-from" className="truncate font-medium text-foreground">
                {from}
              </div>
            )}
            <blockquote
              dir="auto"
              data-slot="prompt-quote-text"
              className="wrap-anywhere line-clamp-2 text-muted-foreground"
            >
              {text}
            </blockquote>
          </div>
          {onJump && (
            // Over the words, and not around them: a button can't hold a quote.
            <button
              type="button"
              data-slot="prompt-quote-jump"
              aria-label={jumpLabel}
              onClick={onJump}
              className="absolute inset-0 cursor-(--glowyx-cursor-action,pointer) rounded-e-[calc(var(--radius)*0.5)] transition-colors duration-150 hover:bg-foreground/5 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring motion-reduce:transition-none"
            />
          )}
          {onRemove && (
            <IconButton
              size="xs"
              label={removeLabel}
              loading={removes}
              data-slot="prompt-quote-remove"
              className="relative -my-0.5 text-muted-foreground"
              onClick={() => {
                const answer = onRemove();
                if (!isPromise(answer)) return;
                setRemoves(true);
                void Promise.resolve(answer).finally(() => setRemoves(false));
              }}
            >
              <XIcon />
            </IconButton>
          )}
        </>
      ),
    },
    ref,
  );
});
