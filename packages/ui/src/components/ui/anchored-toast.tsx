"use client";

import { Toast as BaseToast, type ToastManagerAddOptions } from "@base-ui/react/toast";
import { cn } from "cn";
import { CheckIcon, XIcon } from "lucide-react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useThemeScope } from "../../hooks/use-theme-scope.js";

// So that this compiles without the types of Node. Bundlers put the value in its place.
declare const process: { env: { NODE_ENV?: string } };

function warn(message: string): void {
  try {
    if (process.env.NODE_ENV !== "production") console.warn(`Glowyx UI: ${message}`);
  } catch {
    // No bundler and no Node: nothing says that this is a development build.
  }
}

export type AnchoredToastTone = "default" | "success" | "error";
type Side = NonNullable<BaseToast.Positioner.Props["side"]>;

interface ToastData {
  message: string;
  tone: AnchoredToastTone;
  icon: ReactNode;
  anchor: Element;
  /** Counts the presses of every button, so that each is announced once and draws its tick anew. */
  press: number;
  /** Its button left the page: there is nowhere left to fade. */
  gone?: boolean | undefined;
}
type ToastItem = BaseToast.Root.ToastObject<ToastData>;
type Entry = ToastManagerAddOptions<ToastData> & { id: string; data: ToastData };

const manager = BaseToast.createToastManager<ToastData>();
/** The one toast of each button, as it was shown last. */
const entries = new WeakMap<Element, Entry>();
let presses = 0;
let nextId = 0;

/** Calls made before a toaster listens, oldest first. */
let pending: Entry[] = [];
let listening = false;
let missing: ReturnType<typeof setTimeout> | undefined;

/** Every toaster in the app, oldest first. Only the first shows the toasts, or each would show twice. */
let toasters: object[] = [];
const watchers = new Set<() => void>();

function setToasters(next: object[]) {
  toasters = next;
  for (const watcher of watchers) watcher();
}

function watchToasters(watcher: () => void) {
  watchers.add(watcher);
  return () => {
    watchers.delete(watcher);
  };
}

function add(entry: Entry) {
  if (listening) {
    manager.add(entry);
    return;
  }
  pending = [...pending.filter(({ id }) => id !== entry.id), entry];
  missing ??= setTimeout(() => {
    missing = undefined;
    if (!listening) {
      warn(
        "useAnchoredToast has something to say, but there is no <AnchoredToaster />. Render it once, in the root layout.",
      );
    }
  }, 2000);
}

/** Takes the toast of a button that left the page away with it. */
function drop(anchor: Element) {
  const entry = entries.get(anchor);
  if (!entry || anchor.isConnected) return;
  const { id, data } = entry;
  entries.delete(anchor);
  pending = pending.filter((queued) => queued !== entry);
  // A toast that is closing takes no more changes, so this comes first. Without a place of its own it
  // would do its fading in the corner of the page.
  manager.update(id, { data: { ...data, gone: true } });
  manager.close(id);
}

export interface UseAnchoredToastOptions {
  /** The side of the button it shows on. It moves to the other side if there is no room. Default `"top"`. */
  side?: Side | undefined;
  /** How long it stays, in milliseconds. An error stays for 4000. Default `1500`. */
  timeout?: number | undefined;
}

export interface AnchoredToastOptions {
  /** `"success"` adds a tick, `"error"` a cross and the colour of errors. Default `"default"`. */
  tone?: AnchoredToastTone | undefined;
  /** An icon in place of the tick or the cross, or `false` for none. */
  icon?: ReactNode | undefined;
  /** How long this one stays, in milliseconds. */
  timeout?: number | undefined;
  /** The element it stands beside, in place of the one with `anchorRef`: one hook for many buttons. */
  anchor?: Element | null | undefined;
}

export interface UseAnchoredToastReturn<T extends Element> {
  /** Goes to the `ref` of the button the toast stands beside. */
  anchorRef: (element: T | null) => void;
  /** Shows a short message. At the same button it replaces the last one, and its time starts again. */
  show: (message: string, options?: AnchoredToastOptions) => void;
}

/**
 * Says a word right at the button that was pressed. `<AnchoredToaster />` must be rendered somewhere to
 * show it.
 */
export function useAnchoredToast<T extends Element = HTMLButtonElement>({
  side = "top",
  timeout = 1500,
}: UseAnchoredToastOptions = {}): UseAnchoredToastReturn<T> {
  const button = useRef<T | null>(null);

  const anchorRef = useCallback((element: T | null) => {
    const last = button.current;
    button.current = element;
    // Later: React lets go of a ref before it takes the element out, and also when it only changes hands.
    if (last && last !== element) queueMicrotask(() => drop(last));
  }, []);

  const show = useCallback(
    (message: string, options: AnchoredToastOptions = {}) => {
      const { tone = "default", icon } = options;
      const anchor = options.anchor ?? button.current;
      if (!anchor) {
        warn(
          `the anchored toast "${message}" has no button to stand beside. Give anchorRef to its ref, or pass an anchor.`,
        );
        return;
      }
      if (message.length > 40) {
        warn(
          `the anchored toast "${message}" is longer than 40 characters. Nobody reads that much beside a button: use toast() for it.`,
        );
      }
      const entry: Entry = {
        id: entries.get(anchor)?.id ?? `glowyx-anchored-toast-${++nextId}`,
        timeout: options.timeout ?? (tone === "error" ? 4000 : timeout),
        positionerProps: { anchor, side },
        data: { message, tone, icon, anchor, press: ++presses },
      };
      entries.set(anchor, entry);
      add(entry);
    },
    [side, timeout],
  );

  return useMemo(() => ({ anchorRef, show }), [anchorRef, show]);
}

const toneClasses: Record<AnchoredToastTone, string> = {
  default: "bg-foreground text-background",
  success: "bg-foreground text-background",
  error: "bg-destructive text-destructive-foreground",
};

/** It comes the last 4px from the button's side. */
// Physical, not logical: the positioner says on which side of the button it stands on the screen.
const moveClasses = [
  "group-data-[side=top]/anchored-toast:data-starting-style:translate-y-1",
  "group-data-[side=bottom]/anchored-toast:data-starting-style:-translate-y-1",
  "group-data-[side=left]/anchored-toast:data-starting-style:translate-x-1",
  "group-data-[side=right]/anchored-toast:data-starting-style:-translate-x-1",
].join(" ");

const classes = {
  // Above dialogs, as the Toaster is. A second press on the button must land, so it takes no pointer.
  positioner:
    "group/anchored-toast pointer-events-none z-60 data-anchor-hidden:invisible [&:has(>[data-limited])]:hidden",
  root: [
    // As round as one line is high, which leaves two lines a box with round corners.
    "flex w-max max-w-[min(var(--glowyx-anchored-toast-width,18rem),var(--available-width,100vw))] items-center gap-1.5 rounded-(--glowyx-anchored-toast-radius,1rem) px-3 py-1.5 font-medium text-[0.8125rem] leading-5 forced-colors:border",
    "transition-[opacity,translate] duration-150 ease-out motion-reduce:transition-none",
    "data-ending-style:opacity-0 data-starting-style:opacity-0",
    moveClasses,
  ].join(" "),
  icon: "flex shrink-0 -ms-0.5 [&>svg:not([class*='size-'])]:size-3.5",
  // Both drawings have no line longer than 24, so it starts as a gap and ends as a line.
  drawn:
    "size-3.5 [stroke-dasharray:24] transition-[stroke-dashoffset] duration-250 ease-out starting:[stroke-dashoffset:24] motion-reduce:transition-none",
  text: "min-w-0 text-balance wrap-anywhere",
};

/**
 * Base UI makes a dialog with a Tab stop of it. This holds nothing to act on, and the toaster's own live
 * region says it.
 */
const noDialog = { role: undefined, tabIndex: undefined, "aria-modal": undefined };

/** The word says the same as an open tooltip on the button, only newer: one of them is enough. */
const tooltipGivesWay =
  ":root:has([data-glowyx-anchored-toast][data-popup-open]) [data-slot=tooltip-positioner]{visibility:hidden}";

function AnchoredToastItem({ item }: { item: ToastItem }) {
  const { message, tone, icon, anchor, press, gone } = item.data as ToastData;
  const closing = item.transitionStatus === "ending";

  useEffect(() => {
    // A button of a list that `show` was given by hand has no ref here that says when it goes.
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => drop(anchor));
    observer.observe(anchor);
    return () => observer.disconnect();
  }, [anchor]);

  useEffect(() => {
    if (closing) return;
    const trigger = anchor.closest("[data-base-ui-tooltip-trigger]");
    trigger?.setAttribute("data-glowyx-anchored-toast", "");
    return () => trigger?.removeAttribute("data-glowyx-anchored-toast");
  }, [anchor, closing]);

  let drawing = icon;
  if (drawing === undefined && tone !== "default") {
    const Drawing = tone === "error" ? XIcon : CheckIcon;
    // Another key at each press, so that the line is drawn again.
    drawing = (
      <Drawing
        key={press}
        data-slot="anchored-toast-drawing"
        strokeWidth={2.75}
        className={classes.drawn}
      />
    );
  }
  const hasIcon = drawing !== undefined && drawing !== null && typeof drawing !== "boolean";

  return (
    <BaseToast.Positioner
      toast={item}
      sideOffset={6}
      collisionPadding={8}
      data-slot="anchored-toast-positioner"
      className={cn(classes.positioner, gone && "invisible")}
    >
      <BaseToast.Root
        toast={item}
        swipeDirection={[]}
        {...noDialog}
        aria-hidden="true"
        data-slot="anchored-toast"
        data-tone={tone}
        className={cn(classes.root, toneClasses[tone])}
      >
        {hasIcon && (
          <span data-slot="anchored-toast-icon" className={classes.icon}>
            {drawing}
          </span>
        )}
        <span data-slot="anchored-toast-text" className={classes.text}>
          {message}
        </span>
      </BaseToast.Root>
    </BaseToast.Positioner>
  );
}

function AnchoredToastList({ container }: AnchoredToasterProps) {
  const { toasts } = BaseToast.useToastManager<ToastData>();
  // The button that was pressed changes its own name at times. This comes after it.
  const { announce: say, region } = useAnnounce({ delay: 100 });
  const { announce: interrupt, region: alert } = useAnnounce({ delay: 0, politeness: "assertive" });
  const spoken = useRef(0);

  useEffect(() => {
    const fresh = toasts
      .map((item) => item.data as ToastData)
      .filter(({ press }) => press > spoken.current)
      .sort((a, b) => a.press - b.press);
    for (const { message, tone, press } of fresh) {
      spoken.current = press;
      (tone === "error" ? interrupt : say)(message);
    }
  }, [toasts, say, interrupt]);

  return (
    <>
      {/* An open modal dialog hides the page around it from screen readers, but not what has aria-live. */}
      <span data-slot="anchored-toaster" aria-live="polite" style={{ position: "fixed" }}>
        {region}
        {alert}
      </span>
      <BaseToast.Portal container={container} className={useThemeScope()}>
        {toasts.map((item) => (
          <AnchoredToastItem key={item.id} item={item} />
        ))}
      </BaseToast.Portal>
    </>
  );
}

function ActiveToaster({ container }: AnchoredToasterProps) {
  // A child's effects run before its parent's, so the Provider has subscribed by the time this flushes.
  useEffect(() => {
    listening = true;
    clearTimeout(missing);
    missing = undefined;
    const queued = pending;
    pending = [];
    for (const entry of queued) manager.add(entry);
    return () => {
      listening = false;
    };
  }, []);
  return (
    <BaseToast.Provider toastManager={manager} limit={3}>
      {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
      <style {...{ href: "glowyx-anchored-toast", precedence: "default" }}>{tooltipGivesWay}</style>
      <AnchoredToastList container={container} />
    </BaseToast.Provider>
  );
}

/** `container` is where the toasts go in the page, such as an element in a shadow root. Default: the body. */
export type AnchoredToasterProps = Pick<BaseToast.Portal.Props, "container">;

/**
 * Shows what `useAnchoredToast` says. Render it once, in the root layout, beside the Toaster: the two
 * don't share a limit.
 */
export function AnchoredToaster({ container }: AnchoredToasterProps) {
  const [self] = useState(() => ({}));
  useEffect(() => {
    setToasters([...toasters, self]);
    return () => setToasters(toasters.filter((toaster) => toaster !== self));
  }, [self]);
  const active = useSyncExternalStore(
    watchToasters,
    () => toasters[0] === self,
    () => false,
  );
  return active ? <ActiveToaster container={container} /> : null;
}
