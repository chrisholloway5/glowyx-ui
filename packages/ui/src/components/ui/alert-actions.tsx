"use client";

import { cn } from "cn";
import { XIcon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type MouseEvent,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { Alert, type AlertProps } from "./alert.js";
import { Button, type ButtonProps } from "./button.js";

export interface AlertActionsOwnProps {
  /**
   * Where the buttons stand: under the text, or at the end of its last line for as long as both have
   * room there. Default `"bottom"`.
   */
  side?: "bottom" | "end" | undefined;
}

export type AlertActionsProps = AlertActionsOwnProps & PartProps<"div">;

/** A row for the Buttons of an Alert, after its text. It takes no room while it is empty. */
export const AlertActions = forwardRef<HTMLDivElement, AlertActionsProps>(function AlertActions(
  { side = "bottom", ...props },
  ref,
) {
  return usePart(
    "div",
    "alert-actions",
    cn("flex flex-wrap items-center gap-2 empty:hidden", side === "bottom" && "mt-2"),
    props,
    ref as ForwardedRef<HTMLElement>,
    // Alert lays its text out by it.
    { "data-side": side },
  );
});

/** What `onOpenChange` hears beside the new state. */
export interface AlertOpenChangeDetails {
  reason: "close-press";
  /** The press on the close button. */
  event: globalThis.MouseEvent;
  /** Keeps the alert open. */
  cancel(): void;
  isCanceled: boolean;
}

export interface DismissibleAlertOwnProps {
  /** Whether it shows, when you hold that state yourself. */
  open?: boolean | undefined;
  /** Whether it shows at first, when it holds the state itself. Default `true`. */
  defaultOpen?: boolean | undefined;
  /** Called when the close button is pressed. `details.cancel()` keeps the alert open. */
  onOpenChange?: ((open: boolean, details: AlertOpenChangeDetails) => void) | undefined;
}

export type DismissibleAlertProps = DismissibleAlertOwnProps & AlertProps;

interface Dismissible {
  close: (event: globalThis.MouseEvent) => void;
  small: boolean;
  solid: boolean;
}

const DismissibleContext = createContext<Dismissible | null>(null);

const focusable =
  "a[href],area[href],button,input,select,textarea,summary,iframe,audio[controls],video[controls],[contenteditable],[tabindex]";

/**
 * Hands the focus on when the alert that holds it goes away. Left alone it would fall to the page, and
 * the next Tab would start again at the top. Only a focus that shows, as the keyboard's does: moving it
 * after a tap could open a phone's keyboard or scroll the page away.
 */
function handFocusOn(alert: HTMLElement): void {
  const root = alert.getRootNode() as Document | ShadowRoot;
  const active = root.activeElement;
  if (!active || !alert.contains(active) || !active.matches(":focus-visible")) return;
  // Not out of the dialog that the alert is in.
  const scope = alert.closest("dialog,[role=dialog],[role=alertdialog]") ?? root;
  const others = Array.from(scope.querySelectorAll<HTMLElement>(focusable)).filter(
    (element) =>
      element.tabIndex >= 0 &&
      !alert.contains(element) &&
      !element.matches(":disabled,[inert] *,[aria-hidden=true],[aria-hidden=true] *") &&
      element.checkVisibility?.({ visibilityProperty: true }) !== false,
  );
  const isAfter = (element: HTMLElement) =>
    Boolean(alert.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING);
  const next =
    others.find(isAfter) ??
    others.filter((element) => !element.contains(alert)).at(-1) ??
    alert.parentElement?.closest<HTMLElement>("[tabindex]");
  next?.focus();
}

/** Folds the alert's height and fades it, and the gap that a column leaves around it. */
function fold(alert: HTMLElement): Animation {
  const { height } = getComputedStyle(alert);
  const column = alert.parentElement && getComputedStyle(alert.parentElement);
  const gap =
    column?.display.endsWith("flex") && column.flexDirection.startsWith("column")
      ? Number.parseFloat(column.rowGap) || 0
      : 0;
  const none = "0px";
  return alert.animate(
    [
      { height, minHeight: none },
      {
        height: none,
        minHeight: none,
        paddingTop: none,
        paddingBottom: none,
        borderTopWidth: none,
        borderBottomWidth: none,
        marginTop: none,
        marginBottom: `${-gap}px`,
        opacity: 0,
      },
    ],
    // It keeps its last frame until React has taken it out.
    { duration: 150, easing: "cubic-bezier(0,0,0.2,1)", fill: "forwards" },
  );
}

/**
 * An Alert that goes away when its AlertClose is pressed. It holds its own state, or takes yours with
 * `open`. While it is closed it isn't in the page, so a screen reader reads it again when it comes back.
 */
export const DismissibleAlert = forwardRef<HTMLDivElement, DismissibleAlertProps>(
  function DismissibleAlert(
    { open: openProp, defaultOpen = true, onOpenChange, className, children, ...props },
    ref,
  ) {
    const [ownOpen, setOwnOpen] = useState(defaultOpen);
    const open = openProp ?? ownOpen;
    /** Closed, and done with folding. */
    const [gone, setGone] = useState(!open);
    if (open && gone) setGone(false);
    const reducedMotion = useReducedMotion();
    const root = useRef<HTMLDivElement | null>(null);

    const setRoot = useCallback(
      (element: HTMLDivElement | null) => {
        root.current = element;
        if (typeof ref === "function") return ref(element);
        if (ref) ref.current = element;
      },
      [ref],
    );

    useEffect(() => {
      const alert = root.current;
      if (open || gone || !alert) return;
      handFocusOn(alert);
      if (reducedMotion || !alert.animate) {
        setGone(true);
        return;
      }
      const { overflow, pointerEvents } = alert.style;
      Object.assign(alert.style, { overflow: "hidden", pointerEvents: "none" });
      const folding = fold(alert);
      folding.onfinish = () => setGone(true);
      return () => {
        folding.cancel();
        Object.assign(alert.style, { overflow, pointerEvents });
      };
    }, [open, gone, reducedMotion]);

    if (gone && !open) return null;

    const close = (event: globalThis.MouseEvent) => {
      if (!open) return;
      const details: AlertOpenChangeDetails = {
        reason: "close-press",
        event,
        isCanceled: false,
        cancel() {
          details.isCanceled = true;
        },
      };
      onOpenChange?.(false, details);
      if (!details.isCanceled) setOwnOpen(false);
    };
    const small = props.size === "sm";
    return (
      <DismissibleContext.Provider value={{ close, small, solid: props.appearance === "solid" }}>
        <Alert
          ref={setRoot}
          className={cn(
            "relative",
            // Room for the close button, on the text and not on the box, whose padding may be yours.
            // Not found by its data-slot: a TooltipTrigger that renders it gives it one of its own.
            small
              ? "[&>[data-slot=alert-content]:has([data-alert-close])]:pe-7"
              : "[&>[data-slot=alert-content]:has([data-alert-close])]:pe-8",
            className,
          )}
          {...props}
        >
          {children}
        </Alert>
      </DismissibleContext.Provider>
    );
  },
);

export interface AlertCloseOwnProps {
  /** Its name for a screen reader. Default `"Dismiss"`. */
  label?: string | undefined;
}

export type AlertCloseProps = AlertCloseOwnProps & Omit<ButtonProps, "size" | "loading">;

/**
 * The button in the corner that closes a DismissibleAlert. Put it last, so that it is read after the
 * text and the other buttons. A press whose `onClick` calls `preventDefault()` doesn't close.
 */
export const AlertClose = forwardRef<HTMLElement, AlertCloseProps>(function AlertClose(
  { label = "Dismiss", className, onClick, children, ...props },
  ref,
) {
  const alert = useContext(DismissibleContext);
  if (!alert) {
    throw new Error("AlertClose has nothing to close: put it inside a DismissibleAlert.");
  }
  return (
    <Button
      ref={ref}
      data-slot="alert-close"
      data-alert-close=""
      variant="ghost"
      size={alert.small ? "icon-xs" : "icon-sm"}
      aria-label={label}
      onClick={(event: Parameters<NonNullable<ButtonProps["onClick"]>>[0]) => {
        onClick?.(event);
        if (!event.defaultPrevented) alert.close((event as MouseEvent).nativeEvent);
      }}
      className={mergeClassName(
        cn(
          // Level with the first line of the text.
          alert.small ? "absolute end-2.5 top-2.5" : "absolute end-3 top-3.5 size-7",
          !alert.solid && "text-muted-foreground hover:text-foreground",
        ),
        className,
      )}
      {...props}
    >
      {children ?? <XIcon aria-hidden="true" />}
    </Button>
  );
});
