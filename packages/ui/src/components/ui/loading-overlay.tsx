"use client";

import { cn } from "cn";
import {
  createContext,
  type FocusEvent,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
  version,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import { useTargetRect } from "../../hooks/use-target-rect.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { focusTarget } from "../../lib/skip-link-target.js";
import { isFocusable } from "../../lib/tabbable.js";
import { Progress } from "./progress.js";
import { Spinner } from "./spinner.js";

export interface LoadingOverlayOwnProps {
  /** Whether what is inside is working. */
  loading: boolean;
  /** What it is doing. Screen readers say it as the veil appears. Default `"Loading"`. */
  label?: string | undefined;
  /** What screen readers say once `loading` is over. Set it only if the work went well. */
  doneLabel?: string | undefined;
  /** What lies over the content: a pale veil, a veil with a blur, or nothing. Default `"veil"`. */
  variant?: "veil" | "blur" | "clear" | undefined;
  /** A spinner in the middle, a bar along the top, or a node of yours, such as a LoadingOverlayIndicator. Default `"spinner"`. */
  indicator?: "spinner" | "bar" | ReactNode | undefined;
  /** Shows the label beside the spinner. Default `false`. */
  showLabel?: boolean | undefined;
  /** How long it works before anything shows, in milliseconds. Default `200`. */
  delay?: number | undefined;
  /** How long the veil then stays at least, in milliseconds. Default `400`. */
  minimum?: number | undefined;
  /** After how long `slowLabel` shows under the indicator, in milliseconds. Default `10000`. */
  slowAfter?: number | undefined;
  /** Says that it is still working. `null` for none. Default `"This is taking longer than usual"`. */
  slowLabel?: string | null | undefined;
  /** `"page"` covers the whole window, for a payment or a sign-out. Default `"element"`. */
  scope?: "element" | "page" | undefined;
  /** Keeps clicks, keys and screen readers out of the content for the time. Default `true`. */
  block?: boolean | undefined;
}

export type LoadingOverlayProps = LoadingOverlayOwnProps & PartProps<"div">;

/** Whether an overlay further out shows. Only that one draws anything. */
const CoveredContext = createContext(false);

/** React 18 writes the attribute only for a text, React 19 only for a boolean. */
const inert = { inert: Number.parseInt(version, 10) < 19 ? "" : true } as object;

const veils = {
  veil: "bg-background/60",
  blur: "bg-background/60 backdrop-blur-[2px]",
  clear: "",
};

const surface = cn(
  "border border-border bg-popover text-popover-foreground text-sm",
  popupClasses.shadow,
);

/** `true` once `loading` has lasted so long. */
function useSlow(loading: boolean, after: number): boolean {
  const [slow, setSlow] = useState(false);
  if (slow && !loading) setSlow(false);
  useEffect(() => {
    if (!loading) return;
    // The longest that a browser's timer waits: a longer one, such as Infinity, would run out at once.
    if (!(after < 2 ** 31)) return;
    const timer = setTimeout(() => setSlow(true), after);
    return () => clearTimeout(timer);
  }, [loading, after]);
  return slow && loading;
}

const activeIn = (element: Element) =>
  (element.getRootNode() as Document | ShadowRoot).activeElement;

/**
 * Takes the focus out of what is blocked before the browser throws it away, and gives it back
 * afterwards. Returns the handlers for the element around it all.
 */
function useFocusKeeper(
  root: { readonly current: HTMLElement | null },
  content: { readonly current: HTMLElement | null },
  blocked: boolean,
  visible: boolean,
) {
  /** What has the focus in the content, or had it as it was blocked or as the focus was held. */
  const inside = useRef<HTMLElement | null>(null);
  /** Whether the focus is in our hands: on the wrapper, on a button in the indicator, or in a dialog of the content. */
  const holds = useRef(false);

  // In the effect and not in its clean-up: React puts the focus back to where it was before the change.
  useIsomorphicLayoutEffect(() => {
    const wrapper = root.current;
    if (!wrapper) return;
    const active = activeIn(wrapper);
    const isNowhere = !active || active.matches("body");
    if (blocked) {
      // Some browsers have taken the focus by now, and others do it with the next frame.
      if (inside.current && (inside.current === active || isNowhere)) {
        holds.current = true;
        wrapper.focus({ preventScroll: true });
      }
      return;
    }
    // Without blocking, the focus can be on a button that goes with the indicator.
    if (visible || !holds.current) return;
    const from = inside.current;
    inside.current = null;
    holds.current = false;
    // Somebody who has gone on to another place stays there.
    if (!isNowhere && !wrapper.contains(active)) return;
    if (from?.isConnected && isFocusable(from)) from.focus({ preventScroll: true });
    else focusTarget(wrapper);
  }, [blocked, visible, root]);

  return {
    onFocus({ target, relatedTarget }: FocusEvent<HTMLElement>) {
      const isInside = content.current?.contains(target);
      // A dialog opened from the content can start the work and close: it finds its trigger blocked then,
      // and can't give the focus back. Its events come here, though it is elsewhere in the page.
      const isFromInside = content.current?.contains(relatedTarget as Node | null);
      if (isInside) inside.current = target;
      else if (isFromInside) inside.current = relatedTarget as HTMLElement;
      holds.current = !isInside;
    },
    onBlur({ target }: FocusEvent<HTMLElement>) {
      // Not when the focus goes because the content is blocked.
      if (content.current?.contains(target) && !content.current.hasAttribute("inert")) {
        inside.current = null;
      }
    },
  };
}

/** Keeps the indicator in the middle of what can be seen of the part, however long that is. */
function Middle({ className, children }: { className: string; children: ReactNode }) {
  const layer = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const { rect } = useTargetRect(layer);
  useIsomorphicLayoutEffect(() => {
    const whole = layer.current?.getBoundingClientRect();
    if (!whole || !rect || !box.current) return;
    // How far what is seen has its middle from the middle of it all.
    const top = Math.max(rect.top, 0);
    const bottom = Math.min(rect.bottom, window.innerHeight);
    const left = Math.max(rect.left, 0);
    const right = Math.min(rect.right, document.documentElement.clientWidth);
    if (bottom <= top || right <= left) return;
    const x = (left + right) / 2 - (whole.left + whole.right) / 2;
    const y = (top + bottom) / 2 - (whole.top + whole.bottom) / 2;
    box.current.style.translate = `${Math.round(x)}px ${Math.round(y)}px`;
  }, [rect]);
  return (
    <div
      ref={layer}
      data-slot="loading-overlay-layer"
      className="pointer-events-none absolute inset-0 flex items-center justify-center"
    >
      <div ref={box} data-slot="loading-overlay-middle" className={className}>
        {children}
      </div>
    </div>
  );
}

const middle = "flex max-w-[calc(100%-1rem)] shrink-0 flex-col items-center gap-2";

/**
 * Goes round the part of a page that it covers while that works. The content keeps its size and its
 * place, and can't be used: also not with the keyboard, from the first moment on. The veil waits a
 * little, so that a quick answer shows nothing.
 */
export const LoadingOverlay = forwardRef<HTMLElement, LoadingOverlayProps>(function LoadingOverlay(
  {
    loading,
    label = "Loading",
    doneLabel,
    variant = "veil",
    indicator = "spinner",
    showLabel = false,
    delay,
    minimum,
    slowAfter = 10_000,
    slowLabel = "This is taking longer than usual",
    scope = "element",
    block = true,
    children,
    onFocus,
    onBlur,
    ...props
  },
  ref,
) {
  const isCovered = useContext(CoveredContext);
  const isPending = useSteadyPending(loading, { delay, minimum });
  const isVisible = isPending && !isCovered;
  const isBlocked = block && (loading || isPending);
  const isSlow = useSlow(loading, slowAfter) && isVisible && slowLabel !== null;

  const root = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const setRoot = useMergedRefs(ref, root);
  const focus = useFocusKeeper(root, content, isBlocked, isVisible);

  const { announce, region } = useAnnounce({ delay: 100 });
  useEffect(() => {
    if (isVisible) announce(label);
  }, [isVisible, label, announce]);
  useEffect(() => {
    if (isSlow && slowLabel) announce(slowLabel);
  }, [isSlow, slowLabel, announce]);
  const wasLoading = useRef(loading);
  useEffect(() => {
    if (wasLoading.current && !loading) announce(doneLabel ?? "");
    wasLoading.current = loading;
  }, [loading, doneLabel, announce]);

  // The corners of what it covers: its own, or those of the one thing inside.
  useIsomorphicLayoutEffect(() => {
    const only = content.current?.children.length === 1 && content.current.firstElementChild;
    if (!isVisible || !veil.current || !root.current || !only) return;
    if (Number.parseFloat(getComputedStyle(root.current).borderTopLeftRadius)) return;
    veil.current.style.borderRadius = getComputedStyle(only).borderRadius;
  }, [isVisible]);

  const slow = isSlow && (
    <span
      data-slot="loading-overlay-slow"
      // It is said once, when it comes.
      aria-hidden="true"
      className={cn(
        surface,
        "rounded-(--glowyx-loading-overlay-radius,calc(var(--radius)*1.25)) px-3 py-1.5 text-center",
      )}
    >
      {slowLabel}
    </span>
  );
  const isOwn = indicator === "spinner" || indicator === "bar";
  // Only what people put there themselves can be pressed.
  const middleClasses = cn(middle, !isOwn && "pointer-events-auto");
  const parts = (
    <>
      {indicator === "spinner" && (
        <span
          data-slot="loading-overlay-spinner"
          // The spinner is a status of its own, and would be said a second time.
          aria-hidden="true"
          className={cn(
            surface,
            "flex max-w-full items-center rounded-(--glowyx-loading-overlay-radius,calc(var(--radius)*1.75))",
            showLabel ? "gap-2.5 py-2.5 ps-3 pe-4 font-medium" : "p-2.5",
          )}
        >
          <Spinner className={cn("text-primary", showLabel ? "size-5" : "size-6")} />
          {showLabel && (
            <span data-slot="loading-overlay-label" className="min-w-0 wrap-break-word">
              {label}
            </span>
          )}
        </span>
      )}
      {!isOwn && indicator}
      {slow}
    </>
  );

  return usePart(
    "div",
    "loading-overlay",
    cn(
      "relative outline-none",
      // The veil lies over all of the content, and under a header that sticks to the window.
      scope === "element" && "data-loading:isolate",
    ),
    {
      ...props,
      onFocus(event) {
        focus.onFocus(event);
        onFocus?.(event);
      },
      onBlur(event) {
        focus.onBlur(event);
        onBlur?.(event);
      },
      children: (
        <>
          <CoveredContext.Provider value={isCovered || isPending}>
            <div
              ref={content}
              data-slot="loading-overlay-content"
              aria-busy={loading || undefined}
              // Not a box of its own, so that the children lie in the wrapper as if it weren't there.
              // Without any it is one while it works, and has room for the indicator. The wrapper can't
              // ask for that: with `:empty` in a `:has()`, Chrome looks at the whole page again whenever
              // a text on it changes.
              className={cn("contents", (loading || isPending) && "empty:block empty:min-h-32")}
              {...(isBlocked ? inert : undefined)}
            >
              {children}
            </div>
          </CoveredContext.Provider>
          {region}
          {isVisible && (
            <div
              ref={veil}
              data-slot="loading-overlay-veil"
              className={cn(
                "inset-0 z-50 rounded-[inherit] transition-opacity duration-150 ease-out motion-reduce:transition-none starting:opacity-0 print:hidden",
                scope === "page" ? "fixed rounded-none" : "absolute",
                isBlocked ? "cursor-progress" : "pointer-events-none",
                veils[variant],
              )}
            >
              {indicator === "bar" && (
                <div
                  data-slot="loading-overlay-bar"
                  aria-hidden="true"
                  className="absolute inset-0 overflow-clip rounded-[inherit]"
                >
                  <Progress
                    value={null}
                    aria-label={label}
                    // `position:`, because styles.css leaves the bare word out: it stands in too many comments.
                    className="[position:sticky] top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))] *:data-[slot=progress-track]:h-1 *:data-[slot=progress-track]:rounded-none"
                  />
                </div>
              )}
              {scope === "page" ? (
                <div
                  data-slot="loading-overlay-layer"
                  className="pointer-events-none flex h-full items-center justify-center"
                >
                  <div data-slot="loading-overlay-middle" className={middleClasses}>
                    {parts}
                  </div>
                </div>
              ) : (
                (indicator !== "bar" || slow) && <Middle className={middleClasses}>{parts}</Middle>
              )}
            </div>
          )}
        </>
      ),
    },
    setRoot,
    {
      "data-loading": loading || isPending ? "" : undefined,
      "data-variant": variant,
      tabIndex: isBlocked ? -1 : undefined,
    },
  );
});

export type LoadingOverlayIndicatorProps = PartProps<"div">;

/**
 * The surface for a middle of your own, such as a CircularProgress above a Button that cancels. What is
 * in it can be used while the content can't.
 */
export const LoadingOverlayIndicator = forwardRef<HTMLElement, LoadingOverlayIndicatorProps>(
  function LoadingOverlayIndicator(props, ref) {
    return usePart(
      "div",
      "loading-overlay-indicator",
      cn(
        surface,
        "flex min-w-0 max-w-full flex-col items-center gap-3 rounded-lg p-4 text-center wrap-break-word",
      ),
      props,
      ref,
    );
  },
);
