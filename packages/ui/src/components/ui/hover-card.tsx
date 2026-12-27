"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { Popover as BasePopover } from "@base-ui/react/popover";
import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  createContext,
  createRef,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { keepOpenOnToastPress } from "../../lib/keep-open-on-toast-press.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { Button } from "./button.js";
import { Skeleton } from "./skeleton.js";

/** What a card loads: once for each key, which is a `cacheKey` or the card itself. */
interface Loaded {
  state: "loading" | "ready" | "failed";
  /** What came, or the error. */
  value?: unknown | undefined;
  at: number;
}

/** How long what was loaded is kept, in milliseconds. */
const KEPT = 5 * 60_000;
/** How many shared results are kept. The oldest goes first. */
const MOST = 200;
/** How long the pointer or the focus stays on a trigger before its card is loaded, in milliseconds. */
const INTENT = 100;
/** An error older than this is of an earlier visit, and tried again by itself, in milliseconds. */
const VISIT = 1000;
/** How long the next card of a group opens at once after one has closed, in milliseconds. */
const WARM = 400;

const shared = new Map<string, Loaded>();
const own = new WeakMap<object, Loaded>();
const listeners = new Set<() => void>();

const read = (key: string | object) => (typeof key === "string" ? shared.get(key) : own.get(key));

function write(key: string | object, loaded: Loaded) {
  if (typeof key === "string") {
    shared.delete(key);
    shared.set(key, loaded);
    const [oldest] = shared.keys();
    if (shared.size > MOST && oldest !== undefined) shared.delete(oldest);
  } else {
    own.set(key, loaded);
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Loads what isn't there yet or is too old, and what failed at least `after` milliseconds ago. */
function begin(key: string | object, load: () => Promise<unknown>, after: number) {
  const before = read(key);
  if (before?.state === "loading") return;
  if (before && Date.now() - before.at < (before.state === "ready" ? KEPT : after)) return;
  const mine: Loaded = { state: "loading", at: Date.now() };
  write(key, mine);
  const settle = (state: Loaded["state"], value: unknown) => {
    if (read(key) === mine) write(key, { state, value, at: Date.now() });
  };
  // In a promise of our own, so that a `load` that throws at once fails like one that rejects.
  new Promise((resolve) => resolve(load())).then(
    (value) => settle("ready", value),
    (error) => settle("failed", error),
  );
}

/** One card, the same object for as long as it is mounted. */
interface Card {
  handle: BasePopover.Handle<unknown>;
  positioner: RefObject<HTMLDivElement | null>;
  /** Open because of the pointer alone: it takes no focus, and goes when the pointer does. */
  hovered: boolean;
  trigger: Element | undefined;
}

interface CardContext {
  card: Card;
  hovered: boolean;
  openDelay: number;
  closeDelay: number;
  /** What the result is kept under. */
  source: string | object;
  load: (() => Promise<unknown>) | undefined;
}

const focusIn = (element: Element | null | undefined) =>
  Boolean(element?.contains((element.getRootNode() as Document | ShadowRoot).activeElement));

const HoverCardContext = createContext<CardContext | null>(null);

function useHoverCard(part: string): CardContext {
  const context = useContext(HoverCardContext);
  if (!context) throw new Error(`${part} must be inside HoverCard.`);
  return context;
}

interface Group {
  /** The cards whose popup is in the page: the open one, and any that is still fading out. */
  shown: Set<Card>;
  opened: (card: Card) => void;
  closed: (card: Card) => void;
  /** Called when the group is there. Returns what is done when it goes. */
  start: () => () => void;
}

const HoverCardGroupContext = createContext<{ group: Group; warm: boolean } | null>(null);

export interface HoverCardGroupProps {
  children?: ReactNode | undefined;
}

/**
 * Cards that stand close together, such as those of a row of avatars. Once one was seen, the next
 * opens at once, and only one is open at a time. It renders no element.
 */
export function HoverCardGroup({ children }: HoverCardGroupProps) {
  const [warm, setWarm] = useState(false);
  const [group] = useState<Group>(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let isHere = false;
    const shown = new Set<Card>();
    return {
      shown,
      opened(card) {
        clearTimeout(timer);
        shown.add(card);
        for (const other of shown) {
          if (other !== card && other.handle.isOpen) other.handle.close();
        }
        setWarm(true);
      },
      closed(card) {
        shown.delete(card);
        clearTimeout(timer);
        // The cards of a group that goes say so after it has gone.
        if (isHere && shown.size === 0) timer = setTimeout(() => setWarm(false), WARM);
      },
      start() {
        isHere = true;
        return () => {
          isHere = false;
          clearTimeout(timer);
        };
      },
    };
  });
  useEffect(() => group.start(), [group]);
  const value = useMemo(() => ({ group, warm }), [group, warm]);

  return <HoverCardGroupContext.Provider value={value}>{children}</HoverCardGroupContext.Provider>;
}

export interface HoverCardOwnProps {
  /** How long the pointer rests on the trigger before the card opens, in milliseconds. Default 400. */
  openDelay?: number | undefined;
  /** How long the card stays after the pointer has left it, in milliseconds. Default 200. */
  closeDelay?: number | undefined;
  /**
   * Gets what the card shows, which HoverCardContent hands to its function child. It runs when
   * somebody seems to want the card: a little before it opens on hover, and on focus. What came is
   * kept for 5 minutes, and an error is tried again the next time.
   */
  load?: (() => Promise<unknown>) | undefined;
  /**
   * Cards with the same key load once between them, such as `person:42`. A new key loads anew, so
   * give one also to a card that can come to be about somebody else.
   */
  cacheKey?: string | undefined;
}

export interface HoverCardProps
  extends HoverCardOwnProps,
    Pick<
      BasePopover.Root.Props,
      "open" | "defaultOpen" | "onOpenChange" | "onOpenChangeComplete" | "actionsRef"
    > {
  children?: ReactNode | undefined;
}

/**
 * Holds the open state. The pointer opens the card without moving the focus. A press, by mouse,
 * finger or key, opens it to stay and moves the focus into it.
 */
export function HoverCard({
  openDelay = 400,
  closeDelay = 200,
  load,
  cacheKey,
  onOpenChange,
  onOpenChangeComplete,
  children,
  ...props
}: HoverCardProps) {
  const { group, warm } = useContext(HoverCardGroupContext) ?? {};
  const [card] = useState<Card>(() => ({
    handle: BasePopover.createHandle(),
    positioner: createRef<HTMLDivElement>(),
    hovered: false,
    trigger: undefined,
  }));
  const [hovered, setHovered] = useState(false);

  const change = (open: boolean, details: BasePopover.Root.ChangeEventDetails) => {
    const byPointer = details.reason === "trigger-hover";
    // The trigger pinned a card that was open already: nothing has opened or closed.
    const pinned = open && card.hovered && !byPointer && card.handle.isOpen;
    if (
      byPointer &&
      (open
        ? // A card somebody works in isn't replaced because the pointer passes over the next trigger.
          [...(group?.shown ?? [])].some(
            (other) => other !== card && !other.hovered && other.handle.isOpen,
          )
        : // The pointer closes only what it has opened.
          !card.hovered)
    ) {
      details.cancel();
      return;
    }
    if (!pinned) onOpenChange?.(open, details);
    if (details.isCanceled) return;
    if (open) {
      // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
      card.trigger = details.trigger;
      card.hovered = byPointer;
      setHovered(byPointer);
      // One that opens again while it fades out. Of any other the popup tells the group.
      if (group?.shown.has(card)) group.opened(card);
      return;
    }
    // A pinned card gives the focus back by itself. One that was only hovered can hold it after a
    // press on something in it, and it would be lost with the card.
    if (card.hovered && focusIn(card.positioner.current)) {
      (card.trigger as HTMLElement | undefined)?.focus({ preventScroll: true });
    }
  };

  return (
    <HoverCardContext.Provider
      value={{
        card,
        hovered,
        openDelay: warm ? 0 : openDelay,
        closeDelay,
        source: cacheKey ?? card,
        load,
      }}
    >
      <BasePopover.Root
        handle={card.handle}
        onOpenChange={keepOpenOnToastPress(change)}
        onOpenChangeComplete={(open) => {
          if (!open) {
            // The app may open it next, without a word to onOpenChange.
            // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
            card.hovered = false;
            setHovered(false);
          }
          onOpenChangeComplete?.(open);
        }}
        {...props}
      >
        {children}
      </BasePopover.Root>
    </HoverCardContext.Provider>
  );
}

export type HoverCardTriggerProps = Omit<
  BasePopover.Trigger.Props,
  "handle" | "payload" | "openOnHover" | "delay" | "closeDelay"
>;

/**
 * The button the card belongs to: a name in a text, an Avatar, a tag. On its own it looks like a word
 * with something behind it. With `render` it looks like what it renders.
 */
export const HoverCardTrigger = forwardRef<HTMLButtonElement, HoverCardTriggerProps>(
  function HoverCardTrigger({ className, ...props }, ref) {
    const { card, hovered, openDelay, closeDelay, source, load } = useHoverCard("HoverCardTrigger");
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const stop = () => clearTimeout(timer.current);
    const intend = (after: number) => {
      stop();
      if (!load || props.disabled || card.handle.isOpen) return;
      timer.current = setTimeout(() => begin(source, load, after), INTENT);
    };
    useEffect(() => () => clearTimeout(timer.current), []);

    return (
      <BasePopover.Trigger
        ref={ref}
        data-slot="hover-card-trigger"
        openOnHover
        delay={openDelay}
        closeDelay={closeDelay}
        className={mergeClassName(
          props.render
            ? ""
            : [
                "cursor-(--glowyx-cursor-action,pointer) rounded-xs text-start font-medium underline decoration-dotted underline-offset-4 hover:decoration-solid",
                "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
                // Around a picture there is no word to underline, and the ring follows its shape.
                "has-data-[slot=avatar]:rounded-full has-data-[slot=avatar]:no-underline",
              ],
          className,
        )}
        {...mergeProps<"button">(
          // eslint-disable-next-line -- it wants what an earlier render or an event left there
          {
            onPointerEnter: (event) => {
              if (event.pointerType !== "touch") intend(VISIT);
            },
            onPointerLeave: stop,
            // Focus that comes back from the card, or from a press, says nothing about a next time.
            onFocus: (event) => {
              if (event.currentTarget.matches(":focus-visible")) intend(Number.POSITIVE_INFINITY);
            },
            onBlur: stop,
            onClick: (event) => {
              // A press on a card the pointer has opened keeps it, and moves into it. Base UI would
              // close a card that has been open for half a second.
              if (!hovered || !card.handle.isOpen) return;
              event.preventBaseUIHandler();
              card.handle.open(event.currentTarget.id);
            },
          },
          props as ComponentPropsWithoutRef<"button">,
        )}
      />
    );
  },
);

/** The name of a card, also of one that is loading or has failed. */
function CardName({ className, ...props }: { className?: string; children: ReactNode }) {
  return (
    <BasePopover.Title
      data-slot="hover-card-name"
      className={cn(
        "font-semibold text-sm leading-snug",
        "[&>a]:rounded-xs [&>a]:underline-offset-4 [&>a]:hover:underline [&>a]:focus-visible:outline-hidden [&>a]:focus-visible:ring-(length:--glowyx-ring-width,3px) [&>a]:focus-visible:ring-ring",
        className,
      )}
      {...props}
    />
  );
}

export interface HoverCardContentOwnProps<T = unknown> {
  /** The parts of the card, or a function that makes them from what `load` came back with. */
  children?: (ReactNode | ((value: T) => ReactNode)) | undefined;
  /** Shown while `load` runs. Default: grey shapes for a header, a line and a button. */
  loading?: ReactNode | undefined;
  /**
   * Shown when `load` failed: a node, or a function that gets the error and what tries again.
   * Default: `errorLabel` and a button.
   */
  error?: (ReactNode | ((failed: { error: unknown; retry: () => void }) => ReactNode)) | undefined;
  /** Names the card for screen readers while it loads. Default "Loading details". */
  loadingLabel?: string | undefined;
  /** Says that loading failed. Default "The details couldn’t be loaded". */
  errorLabel?: string | undefined;
  /** The button that tries again. Default "Try again". */
  retryLabel?: string | undefined;
}

export interface HoverCardContentProps<T = unknown>
  extends Omit<BasePopover.Popup.Props, "children">,
    HoverCardContentOwnProps<T>,
    Pick<
      BasePopover.Positioner.Props,
      "side" | "sideOffset" | "align" | "alignOffset" | "collisionPadding" | "anchor"
    >,
    Pick<BasePopover.Portal.Props, "container"> {}

/** The popup, a part of its own so that it is there only while the card is open. */
const HoverCardPopup = forwardRef<
  HTMLDivElement,
  Omit<BasePopover.Popup.Props, "children"> & HoverCardContentOwnProps
>(function HoverCardPopup(
  {
    className,
    children,
    loading,
    error,
    loadingLabel = "Loading details",
    errorLabel = "The details couldn’t be loaded",
    retryLabel = "Try again",
    ...props
  },
  ref,
) {
  const { card, hovered, source, load } = useHoverCard("HoverCardContent");
  const group = useContext(HoverCardGroupContext)?.group;
  const loaded = useSyncExternalStore(
    subscribe,
    () => read(source),
    () => undefined,
  );
  const state = load ? (loaded?.state ?? "loading") : "ready";
  const retry = () => {
    // The button that was pressed goes with the error. The focus stays in the card.
    const popup = card.positioner.current?.querySelector<HTMLElement>(
      "[data-slot=hover-card-content]",
    );
    if (focusIn(popup)) popup?.focus({ preventScroll: true });
    if (load) begin(source, load, 0);
  };

  // Before the first paint, so that an error of last time isn't seen for a moment.
  // Once for each card that opens, not for each new function.
  useIsomorphicLayoutEffect(() => load && begin(source, load, VISIT), [source, !load]);

  // From here, so that the group also hears of a card the app opens, and not of one it keeps closed.
  useEffect(() => {
    group?.opened(card);
    return () => group?.closed(card);
  }, [group, card]);

  // The trigger has moved away from under the pointer, and the card with it.
  useEffect(() => {
    const doc = card.trigger?.ownerDocument;
    if (!hovered || !doc) return;
    const onScroll = ({ target }: Event) => {
      if (target === doc || (target as Node).contains(card.trigger ?? null)) card.handle.close();
    };
    doc.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => doc.removeEventListener("scroll", onScroll, { capture: true });
  }, [card, hovered]);

  // Somebody who has moved into the card hears its name as "Loading", so also what came after it.
  const waited = useRef(false);
  const [said, setSaid] = useState("");
  useEffect(() => {
    if (state === "loading") {
      waited.current = true;
      // eslint-disable-next-line -- only an effect knows it
      setSaid("");
    } else if (waited.current) {
      waited.current = false;
      // A press that comes later moves into the card, and its name is read out with that.
      if (hovered) return;
      const popup = card.positioner.current;
      setSaid((popup?.querySelector("[data-slot=hover-card-name]") ?? popup)?.textContent ?? "");
    }
  }, [state, hovered, card]);

  let content = typeof children === "function" ? null : children;
  if (state === "loading") {
    content = (
      <>
        <CardName className="sr-only">{loadingLabel}</CardName>
        {loading ?? (
          <>
            <div data-slot="hover-card-loading" className="flex items-center gap-3">
              <Skeleton className="size-12 shrink-0 rounded-full" />
              <div data-slot="hover-card-loading" className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-3/4" />
              </div>
            </div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-8 w-24" />
          </>
        )}
      </>
    );
  } else if (state === "failed" && typeof error === "function") {
    content = error({ error: loaded?.value, retry });
  } else if (state === "failed") {
    content = (error as ReactNode) ?? (
      <>
        <CardName>{errorLabel}</CardName>
        <Button variant="outline" size="sm" className="self-start" onClick={retry}>
          {retryLabel}
        </Button>
      </>
    );
  } else if (typeof children === "function") {
    content = children(loaded?.value);
  }

  return (
    <BasePopover.Popup
      ref={ref}
      data-slot="hover-card-content"
      aria-busy={state === "loading" || undefined}
      className={mergeClassName(
        cn(
          popupClasses.surface,
          // `relative` holds what is absolute inside it, such as `sr-only` text, which would escape
          // the scrolling and make the page longer.
          "relative flex max-h-(--available-height) w-(--glowyx-hover-card-width,--spacing(80)) scroll-py-4 flex-col gap-(--glowyx-hover-card-gap,--spacing(3)) overflow-y-auto overscroll-contain p-4 text-sm",
          // In a column, the cover would otherwise be squashed before the card scrolls.
          "[:where(&)>*]:shrink-0",
          // Browsers draw a scrollbar's track square, over the round corners.
          "[scrollbar-color:var(--input)_transparent]",
        ),
        className,
      )}
      {...props}
    >
      {content}
      {load && (
        <span role="status" data-slot="hover-card-status" className="sr-only">
          {said}
        </span>
      )}
    </BasePopover.Popup>
  );
});

/**
 * The card. With `load` on HoverCard, its child is a function: `{(person: Person) => …}`. It scrolls
 * when it is taller than the space beside its trigger.
 */
export const HoverCardContent = forwardRef<HTMLDivElement, HoverCardContentProps>(
  function HoverCardContent(
    { side, sideOffset = 4, align, alignOffset, collisionPadding, anchor, container, ...props },
    ref,
  ) {
    const { card } = useHoverCard("HoverCardContent");
    return (
      <BasePopover.Portal container={container} className={useThemeScope()}>
        <BasePopover.Positioner
          // The types of React 18 know no ref that says that it may be empty.
          // eslint-disable-next-line -- it wants what an earlier render or an event left there
          ref={card.positioner as RefObject<HTMLDivElement>}
          data-slot="hover-card-positioner"
          className={popupClasses.positioner}
          side={side}
          sideOffset={sideOffset}
          align={align}
          alignOffset={alignOffset}
          collisionPadding={collisionPadding}
          anchor={anchor}
        >
          <HoverCardPopup ref={ref} {...props} />
        </BasePopover.Positioner>
      </BasePopover.Portal>
    );
  },
) as <T = unknown>(props: HoverCardContentProps<T> & RefAttributes<HTMLDivElement>) => ReactElement;

export type HoverCardMediaProps = PartProps<"div">;

/** A cover across the top, 80px high. Put an image in it, or give it a background. */
export const HoverCardMedia = forwardRef<HTMLElement, HoverCardMediaProps>(function HoverCardMedia(
  props,
  ref: ForwardedRef<HTMLElement>,
) {
  return usePart(
    "div",
    "hover-card-media",
    "-mx-4 -mt-4 h-20 overflow-hidden bg-muted [:where(&)>:where(img)]:size-full [:where(&)>:where(img)]:object-cover",
    props,
    ref,
  );
});

export interface HoverCardHeaderOwnProps {
  /** An Avatar, or another picture of about 48px. */
  avatar?: ReactNode | undefined;
  /** Who or what it is, as text or as a link to its page. It names the card for screen readers. */
  name: ReactNode;
  /** A line below the name. */
  description?: ReactNode | undefined;
}

export interface HoverCardHeaderProps extends HoverCardHeaderOwnProps, PartProps<"div"> {}

/** The picture, the name and a line. Its children stand after them, at the end: a Badge, say. */
export const HoverCardHeader = forwardRef<HTMLElement, HoverCardHeaderProps>(
  function HoverCardHeader(
    { avatar, name, description, children, ...props },
    ref: ForwardedRef<HTMLElement>,
  ) {
    return usePart(
      "div",
      "hover-card-header",
      cn(
        // With large text on a small screen, what stands beside the words goes above and below them.
        "flex flex-wrap items-start gap-3",
        // Below a cover the picture reaches half into it, with a ring in the colour of the card. The header
        // says so in variables: a rule that goes from the cover to the picture would have a browser style
        // the pictures and buttons of a whole page again, as a menu opens beside them.
        "[[data-slot=hover-card-media]+&]:[--glowyx-hover-card-lift:--spacing(-9)] [[data-slot=hover-card-media]+&]:[--glowyx-hover-card-ring:4px] [[data-slot=hover-card-media]+&]:[--glowyx-hover-card-ring-color:var(--popover)]",
        "[:where(&)>:not(br):where([data-slot=avatar])]:mt-(--glowyx-hover-card-lift,0px) [:where(&)>:not(br):where([data-slot=avatar])]:ring-(length:--glowyx-hover-card-ring,0px) [:where(&)>:not(br):where([data-slot=avatar])]:ring-(color:--glowyx-hover-card-ring-color,currentcolor)",
      ),
      {
        ...props,
        children: (
          <>
            {avatar}
            <div
              data-slot="hover-card-text"
              className="flex min-w-0 flex-1 basis-36 flex-col gap-0.5 self-center"
            >
              <CardName>{name}</CardName>
              {description != null && (
                <BasePopover.Description
                  data-slot="hover-card-description"
                  className="text-muted-foreground"
                >
                  {description}
                </BasePopover.Description>
              )}
            </div>
            {children}
          </>
        ),
      },
      ref,
    );
  },
);

export interface HoverCardFactsOwnProps {
  /** The facts in order. One whose value is `null`, `undefined` or `false` is left out. */
  items: readonly { label: ReactNode; value: ReactNode }[];
}

export interface HoverCardFactsProps
  extends HoverCardFactsOwnProps,
    Omit<PartProps<"dl">, "children"> {}

/** A short list of terms and their values, in two columns. */
export const HoverCardFacts = forwardRef<HTMLElement, HoverCardFactsProps>(function HoverCardFacts(
  { items, ...props },
  ref: ForwardedRef<HTMLElement>,
) {
  const known = items.filter(({ value }) => value != null && value !== false);
  return usePart(
    "dl",
    "hover-card-facts",
    "grid grid-cols-[fit-content(45%)_minmax(0,1fr)] gap-x-4 gap-y-1.5 empty:hidden",
    {
      ...props,
      children: known.map(({ label, value }, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the facts have no other name, and hold no state.
        <div key={index} data-slot="hover-card-fact" className="contents">
          <dt data-slot="hover-card-term" className="text-muted-foreground">
            {label}
          </dt>
          <dd data-slot="hover-card-value" className="wrap-anywhere min-w-0">
            {value}
          </dd>
        </div>
      )),
    },
    ref,
  );
});

export type HoverCardActionsProps = PartProps<"div">;

/** A row of Buttons, best with `size="sm"`. */
export const HoverCardActions = forwardRef<HTMLElement, HoverCardActionsProps>(
  function HoverCardActions(props, ref: ForwardedRef<HTMLElement>) {
    return usePart("div", "hover-card-actions", "flex flex-wrap gap-2 empty:hidden", props, ref);
  },
);
