"use client";

import { cn } from "cn";
import { ClockIcon, LockIcon, LogInIcon, ShieldIcon } from "lucide-react";
import {
  type CSSProperties,
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  version,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useElementSize } from "../../hooks/use-element-size.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { popupClasses } from "../../lib/popup-styles.js";

export type LockedContentVariant = "fade" | "blur" | "veil" | "replace";
export type LockedContentReason = "sign-in" | "plan" | "permission" | "soon";

export interface LockedContentOwnProps {
  /** Whether it is locked. When it turns `false`, the content stays where it is and opens. Default `true`. */
  locked?: boolean | undefined;
  /**
   * How the content shows while it is locked. `"fade"` lets a text run out, with the message under it.
   * `"blur"` and `"veil"` are for charts and tables. `"replace"` leaves only its room. Default `"fade"`.
   */
  variant?: LockedContentVariant | undefined;
  /** Why it is locked, which sets the icon and the word a screen reader reads. Default `"plan"`. */
  reason?: LockedContentReason | undefined;
  /** That word, for another language. Default "Needs a plan", by the reason. */
  reasonLabel?: string | undefined;
  /** What stands in the way of the content: a LockedContentMessage. */
  message: ReactNode;
  /** How much of the content `"fade"` shows, in px or as a CSS length. Default `"12rem"`. */
  previewHeight?: number | string | undefined;
  /** Where the message stands, and how its text runs. Default `"center"`. */
  align?: "center" | "start" | undefined;
  /** The size of the message. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** What a screen reader hears when it opens. Default `"Unlocked"`. */
  unlockedLabel?: string | undefined;
  /**
   * A sample of the content, never the real thing: whatever you put here is in the page's source for
   * anyone to read.
   */
  children?: ReactNode | undefined;
}

export type LockedContentProps = LockedContentOwnProps &
  Omit<PartProps<"div">, keyof LockedContentOwnProps>;

interface LockedContentContextValue {
  reason: LockedContentReason;
  reasonLabel: string;
  align: "center" | "start";
  size: "sm" | "md";
  /** The title's id, which names the message. */
  titleId: string | undefined;
  setTitleId: (id: string | undefined) => void;
}

const LockedContentContext = createContext<LockedContentContextValue>({
  reason: "plan",
  reasonLabel: "Needs a plan",
  align: "center",
  size: "md",
  titleId: undefined,
  setTitleId: () => {},
});

const reasons: Record<LockedContentReason, { icon: typeof LockIcon; label: string }> = {
  "sign-in": { icon: LogInIcon, label: "Needs a sign-in" },
  plan: { icon: LockIcon, label: "Needs a plan" },
  permission: { icon: ShieldIcon, label: "Needs permission" },
  soon: { icon: ClockIcon, label: "Coming soon" },
};

/** From so many px² on, a blur takes longer to draw than a frame of scrolling has. */
const LARGE = 1_000_000;

// The types of React 18 don't know the attribute, and it needs a text there.
const inert = { inert: Number.parseInt(version, 10) < 19 ? "" : true } as object;

const previewClasses: Record<LockedContentVariant, string> = {
  // A mask and not a gradient: it runs into the colour of whatever it stands on.
  fade: "max-h-(--glowyx-locked-content-preview) overflow-hidden [mask-image:linear-gradient(to_bottom,#000_25%,transparent)]",
  blur: "blur-[6px]",
  // The rest of it is the colour of whatever it stands on.
  veil: "opacity-30",
  replace: "invisible",
};

const overlayClasses = {
  // It lies on the end of the fade, where nothing can be read any more.
  fade: "relative -mt-14 flex print:mt-0",
  // As high as the content, whatever the message is. The message asks for this height, less the padding,
  // and so has its size before there is a script. It keeps to the part of the content that is in view.
  over: "pointer-events-none relative col-start-1 row-start-1 flex min-w-0 items-center p-3 [container:locked-content/size] *:pointer-events-auto print:p-0 print:[container-type:normal]",
};

/**
 * Shows that something is there but needs a sign-in, a plan or a right. It hides nothing by itself:
 * give it sample data, and send the real thing only to people who may see it.
 */
export const LockedContent = forwardRef<HTMLDivElement, LockedContentProps>(function LockedContent(
  {
    locked = true,
    variant = "fade",
    reason = "plan",
    reasonLabel = reasons[reason].label,
    message,
    previewHeight = "12rem",
    align = "center",
    size = "md",
    unlockedLabel = "Unlocked",
    children,
    style,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const preview = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const [titleId, setTitleId] = useState<string>();
  const area = useElementSize(preview);
  const shown = variant === "blur" && area && area.width * area.height > LARGE ? "veil" : variant;

  const isOver = locked && variant !== "fade";
  /** What a message needs that is higher than its place, in px: a long text in a narrow one. */
  const [need, setNeed] = useState<number>();
  useIsomorphicLayoutEffect(() => {
    const [content, over] = [preview.current, overlay.current];
    const card = over?.firstElementChild;
    if (!isOver || !content || !(card instanceof HTMLElement)) return;
    const look = () => {
      const room = 2 * (Number.parseFloat(getComputedStyle(over as HTMLElement).paddingTop) || 0);
      const height = card.offsetHeight + room;
      setNeed(height > content.offsetHeight ? height : undefined);
    };
    look();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(look);
    observer.observe(content);
    observer.observe(card);
    return () => observer.disconnect();
  }, [isOver]);

  const { announce, region } = useAnnounce({ delay: 100 });
  const wasLocked = useRef(locked);
  useEffect(() => {
    if (wasLocked.current && !locked) announce(unlockedLabel);
    wasLocked.current = locked;
  }, [locked, announce, unlockedLabel]);
  // The button that was pressed goes with the message. What it opened is the next thing to read.
  useFocusHandover(root, locked, () => preview.current);

  const context = useMemo(
    () => ({ reason, reasonLabel, align, size, titleId, setTitleId }),
    [reason, reasonLabel, align, size, titleId],
  );

  const parts = (
    <>
      {/* An open modal dialog hides the page around it from screen readers, but not what has aria-live. */}
      <span data-slot="locked-content-status" aria-live="polite" style={{ position: "fixed" }}>
        {region}
      </span>
      {/* The same element in both states, so that the content is never mounted a second time. */}
      <div
        ref={preview}
        data-slot="locked-content-preview"
        tabIndex={-1}
        aria-hidden={locked || undefined}
        {...(locked && inert)}
        className={cn(
          "min-w-0 rounded-sm transition-[opacity,filter] duration-300 ease-out focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring motion-reduce:transition-none",
          locked && "isolate select-none self-start print:hidden",
          isOver && "col-start-1 row-start-1",
          locked && previewClasses[shown],
        )}
      >
        {children}
      </div>
      {locked && (
        <div
          ref={overlay}
          data-slot="locked-content-overlay"
          className={cn(
            variant === "fade" ? overlayClasses.fade : overlayClasses.over,
            align === "center" ? "justify-center" : "justify-start",
          )}
        >
          <LockedContentContext.Provider value={context}>{message}</LockedContentContext.Provider>
        </div>
      )}
    </>
  );

  return usePart(
    "div",
    "locked-content",
    cn(
      "relative min-w-0",
      isOver && "grid grid-cols-[minmax(0,1fr)] print:min-h-0!",
      // The blur reaches beyond the content. Not hidden, which would keep the message from following.
      locked && shown === "blur" && "overflow-clip",
    ),
    {
      ...props,
      style: {
        "--glowyx-locked-content-preview":
          typeof previewHeight === "number" ? `${previewHeight}px` : previewHeight,
        ...(isOver && need !== undefined && { minHeight: need }),
        ...style,
      } as CSSProperties,
      children: parts,
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-locked": locked ? "" : undefined, "data-variant": shown },
  );
});

export interface LockedContentMessageOwnProps {
  /** An icon in place of the one that goes with the reason, or null for none. */
  icon?: ReactNode | undefined;
}

export type LockedContentMessageProps = LockedContentMessageOwnProps & PartProps<"div">;

const messageClasses = {
  base: "box-border w-full min-w-0 wrap-break-word border-(length:--glowyx-line,1px) border-border bg-popover text-popover-foreground print:static print:border-0 print:shadow-none",
  // In a content that is higher than the window it stays in view for as long as the content does.
  sticky: "sticky top-3 bottom-3",
  box: {
    sm: "max-w-(--glowyx-locked-content-width,--spacing(72)) gap-2.5 rounded-(--glowyx-locked-content-radius,var(--glowyx-radius-popup,--theme(--radius-lg))) p-4",
    md: "max-w-(--glowyx-locked-content-width,--spacing(96)) gap-3 rounded-(--glowyx-locked-content-radius,var(--glowyx-radius-popup,--theme(--radius-xl))) p-6",
  },
  // Without its icon and with less around it, where the content is hardly higher than a message.
  tight:
    "[@container_locked-content_(9.5rem<=height<14.5rem)]:gap-1.5 [@container_locked-content_(9.5rem<=height<14.5rem)]:p-4",
  // Over low content it is one line, or as few as it takes in a narrow place.
  low: "[@container_locked-content_(height<9.5rem)]:w-auto [@container_locked-content_(height<9.5rem)]:max-w-full [@container_locked-content_(height<9.5rem)]:flex-row [@container_locked-content_(height<9.5rem)]:flex-wrap [@container_locked-content_(height<9.5rem)]:items-center [@container_locked-content_(height<9.5rem)]:gap-x-2.5 [@container_locked-content_(height<9.5rem)]:gap-y-1 [@container_locked-content_(height<9.5rem)]:rounded-(--glowyx-locked-content-radius,var(--glowyx-radius-popup,--theme(--radius-lg))) [@container_locked-content_(height<9.5rem)]:px-3 [@container_locked-content_(height<9.5rem)]:py-1.5 [@container_locked-content_(height<9.5rem)]:text-start",
  chip: {
    base: "flex shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary forced-colors:border",
    sm: "size-8 [&>svg:not([class*='size-'])]:size-4",
    md: "size-10 [&>svg:not([class*='size-'])]:size-5",
    tight: "[@container_locked-content_(9.5rem<=height<14.5rem)]:hidden",
    low: "[@container_locked-content_(height<9.5rem)]:size-6 [@container_locked-content_(height<9.5rem)]:[&>svg:not([class*='size-'])]:size-3.5",
  },
};

/** The card with the title, a sentence and a button. It is a region named by its title. */
export const LockedContentMessage = forwardRef<HTMLDivElement, LockedContentMessageProps>(
  function LockedContentMessage({ icon, children, ...props }, ref) {
    const { reason, reasonLabel, align, size, titleId } = useContext(LockedContentContext);
    const Icon = reasons[reason].icon;
    const mark = icon === undefined ? <Icon /> : icon;
    return usePart(
      "div",
      "locked-content-message",
      cn(
        messageClasses.base,
        messageClasses.sticky,
        popupClasses.shadow,
        "flex flex-col",
        messageClasses.box[size],
        align === "center" ? "items-center text-center" : "items-start text-start",
        messageClasses.tight,
        messageClasses.low,
      ),
      {
        ...props,
        children: (
          <>
            {mark != null && mark !== false && (
              <span
                data-slot="locked-content-icon"
                aria-hidden="true"
                className={cn(
                  messageClasses.chip.base,
                  messageClasses.chip[size],
                  messageClasses.chip.tight,
                  messageClasses.chip.low,
                )}
              >
                {mark}
              </span>
            )}
            <span data-slot="locked-content-reason" className="sr-only">
              {reasonLabel}
            </span>
            {children}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      {
        role: "region",
        "aria-labelledby": props["aria-label"] === undefined ? titleId : undefined,
        "data-size": size,
      },
    );
  },
);

export type LockedContentTitleProps = PartProps<"h3">;

/** What is behind it, in a few words. `render={<h2 />}` where the page's outline asks for another. */
export const LockedContentTitle = forwardRef<HTMLHeadingElement, LockedContentTitleProps>(
  function LockedContentTitle(props, ref) {
    const { size, setTitleId } = useContext(LockedContentContext);
    const ownId = useId();
    const id = props.id ?? ownId;
    useIsomorphicLayoutEffect(() => {
      setTitleId(id);
      return () => setTitleId(undefined);
    }, [id, setTitleId]);
    return usePart(
      "h3",
      "locked-content-title",
      cn(
        "m-0 min-w-0 text-balance font-medium text-inherit",
        size === "sm" ? "text-sm leading-5" : "text-base leading-6",
        "[@container_locked-content_(height<9.5rem)]:text-sm [@container_locked-content_(height<9.5rem)]:leading-5",
      ),
      props,
      ref as ForwardedRef<HTMLElement>,
      { id },
    );
  },
);

export type LockedContentDescriptionProps = PartProps<"p">;

/** One sentence that says how to get there. In a low place it is left to screen readers. */
export const LockedContentDescription = forwardRef<
  HTMLParagraphElement,
  LockedContentDescriptionProps
>(function LockedContentDescription(props, ref) {
  const { size } = useContext(LockedContentContext);
  return usePart(
    "p",
    "locked-content-description",
    cn(
      "m-0 text-pretty text-muted-foreground",
      size === "sm" ? "text-[0.8125rem] leading-5" : "text-sm",
      "[@container_locked-content_(height<9.5rem)]:sr-only",
    ),
    props,
    ref as ForwardedRef<HTMLElement>,
  );
});

export type LockedContentActionsProps = PartProps<"div">;

/** A row for one or two Buttons or links. */
export const LockedContentActions = forwardRef<HTMLDivElement, LockedContentActionsProps>(
  function LockedContentActions(props, ref) {
    const { align } = useContext(LockedContentContext);
    return usePart(
      "div",
      "locked-content-actions",
      cn(
        "mt-1 flex flex-wrap items-center gap-2 empty:hidden print:hidden",
        align === "center" && "justify-center",
        "[@container_locked-content_(height<9.5rem)]:mt-0 [@container_locked-content_(height<9.5rem)]:[&_.glowyx]:h-7 [@container_locked-content_(height<9.5rem)]:[&_.glowyx]:px-3 [@container_locked-content_(height<9.5rem)]:[&_.glowyx]:text-xs",
      ),
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);
