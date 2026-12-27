"use client";

import { cn } from "cn";
import {
  CheckIcon,
  CloudOffIcon,
  type LucideIcon,
  RefreshCwIcon,
  SignalLowIcon,
  WifiOffIcon,
} from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import {
  type UseConnectionOptions,
  type UseConnectionReturn,
  useConnection,
} from "../../hooks/use-connection.js";
import { useDeadline } from "../../hooks/use-deadline.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { focusTarget } from "../../lib/skip-link-target.js";
import { statusChip, statusClasses } from "../../lib/status-styles.js";
import { Banner, BannerActions, BannerContent } from "./banner.js";
import { Button } from "./button.js";
import { toast } from "./toast.js";

/** What is known about the connection. `back` comes by itself after an outage that was shown. */
export type ConnectionNoticeStatus =
  "offline" | "unreachable" | "reconnecting" | "degraded" | "back";

export interface ConnectionNoticeLabels {
  /** The browser says that there is no network. Default "You are offline". */
  offline: string;
  /** There is one, but your server doesn't answer. Default "Can't reach the server". */
  unreachable: string;
  /** A try is on its way. Default "Reconnecting…". */
  reconnecting: string;
  /** Default "The connection is weak". */
  degraded: string;
  /** Default "Back online". */
  back: string;
  /** Default "Trying again in 12 s", and in minutes from one minute on. */
  retryIn: (seconds: number) => string;
  /** The button. Default "Try now". */
  retry: string;
  /** Default "3 changes will be sent later". */
  pendingChanges: (count: number) => string;
  /** The notice's name in a screen reader's list of regions. Default "Connection". */
  region: string;
}

const words: ConnectionNoticeLabels = {
  offline: "You are offline",
  unreachable: "Can't reach the server",
  reconnecting: "Reconnecting…",
  degraded: "The connection is weak",
  back: "Back online",
  retryIn: (seconds) =>
    seconds < 60
      ? `Trying again in ${seconds} s`
      : `Trying again in ${Math.ceil(seconds / 60)} min`,
  retry: "Try now",
  pendingChanges: (count) =>
    count === 1 ? "1 change will be sent later" : `${count} changes will be sent later`,
  region: "Connection",
};

/** What a function child gets, for a notice of your own. */
export interface ConnectionNoticeContext {
  status: ConnectionNoticeStatus;
  /** Whole seconds until the next try, or `null` when none is planned. */
  secondsLeft: number | null;
  /** Tries now. `null` when there is nothing to try. */
  retry: (() => void) | null;
}

export interface ConnectionNoticeOwnProps {
  /**
   * How to find out whether your server answers: an address, or a function whose promise says so.
   * Without it only the browser's word is left, and there is no Try now.
   */
  ping?: UseConnectionOptions["ping"] | undefined;
  /** The waits before each new try, in milliseconds. Default `[2000, 5000, 15000, 30000]`. */
  interval?: UseConnectionOptions["interval"] | undefined;
  /** The answer of a `useConnection` of your own, which your requests can report to. */
  connection?: Pick<UseConnectionReturn, "status" | "retryAt" | "check"> | undefined;
  /** What you know yourself, such as from a WebSocket. It then looks for nothing by itself. */
  status?: "online" | Exclude<ConnectionNoticeStatus, "back"> | undefined;
  /** With `status`: when the next try is due, as a time stamp. */
  retryAt?: number | Date | null | undefined;
  /** With `status`: runs when Try now is pressed. Without it there is no such button. */
  onRetry?: (() => void) | undefined;
  /** A capsule over the page, a bar across it, or a toast, which needs the `Toaster`. Default `"pill"`. */
  variant?: "pill" | "bar" | "toast" | undefined;
  /** The edge it stands at. A toast stands where the others do. Default `"top"`. */
  position?: "top" | "bottom" | undefined;
  /** How long an outage lasts before it is shown, in milliseconds. Default `2000`. */
  graceMs?: number | undefined;
  /** How long it says that the connection is back, in milliseconds. Default `3000`. */
  backForMs?: number | undefined;
  /** How many changes wait to be sent. */
  pendingChanges?: number | undefined;
  /** The element that scrolls, when it isn't the page. */
  target?: RefObject<HTMLElement | null> | undefined;
  /** Its words, for another language. */
  labels?: Partial<ConnectionNoticeLabels> | undefined;
  /** Draws the notice in your own way, while there is something to say. */
  children?: ((context: ConnectionNoticeContext) => ReactNode) | undefined;
}
export type ConnectionNoticeProps = ConnectionNoticeOwnProps &
  Omit<ComponentPropsWithoutRef<"section">, keyof ConnectionNoticeOwnProps>;

const icons: Record<ConnectionNoticeStatus, LucideIcon> = {
  offline: WifiOffIcon,
  unreachable: CloudOffIcon,
  reconnecting: RefreshCwIcon,
  degraded: SignalLowIcon,
  back: CheckIcon,
};

type Target = RefObject<HTMLElement | null> | undefined;

/**
 * Those that have something to say. Of several for one page, such as in two layouts, the first draws,
 * and the next when it goes. Each box that scrolls by itself may have its own.
 */
let instances: readonly { target: Target }[] = [];
const watchers = new Set<() => void>();
function setInstances(next: typeof instances) {
  instances = next;
  for (const watcher of watchers) watcher();
}
const watchInstances = (watcher: () => void) => {
  watchers.add(watcher);
  return () => watchers.delete(watcher);
};

function useIsFirst(speaks: boolean, target: Target): boolean {
  const [me, setMe] = useState<{ target: Target } | null>(null);
  useEffect(() => {
    if (!speaks) return;
    const mine = { target };
    setInstances([...instances, mine]);
    // eslint-disable-next-line -- who comes first is known only once all are in the page
    setMe(mine);
    return () => setInstances(instances.filter((other) => other !== mine));
  }, [speaks, target]);
  return useSyncExternalStore(
    watchInstances,
    () => me !== null && instances.find((other) => other.target === me.target) === me,
    () => false,
  );
}

const watchBrowser = (listener: () => void) => {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
};
const useBrowserIsOffline = () =>
  useSyncExternalStore(
    watchBrowser,
    () => navigator.onLine === false,
    () => false,
  );

/** Lets a short outage pass in silence, and says that the connection is back only to those who saw it go. */
function useShown(isOut: boolean, graceMs: number, backForMs: number) {
  const [phase, setPhase] = useState<"none" | "out" | "back">("none");
  const isNew = useRef(true);
  const times = useRef({ graceMs, backForMs });
  useEffect(() => {
    times.current = { graceMs, backForMs };
  });
  useEffect(() => {
    if (!isOut) {
      // eslint-disable-next-line -- the end of an outage is news only to those who saw it
      setPhase((phase) => (phase === "out" ? "back" : phase));
      return;
    }
    // Whoever opens the page without a connection is waiting for an answer already.
    const wait = isNew.current ? 0 : times.current.graceMs;
    const timer = setTimeout(() => setPhase("out"), wait);
    return () => clearTimeout(timer);
  }, [isOut]);
  useEffect(() => {
    // The browser is asked right after the first paint. What comes later than that is news.
    const timer = setTimeout(() => {
      isNew.current = false;
    }, 100);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (phase !== "back") return;
    const timer = setTimeout(() => setPhase("none"), times.current.backForMs);
    return () => clearTimeout(timer);
  }, [phase]);
  return phase;
}

const secondsOf = (remaining: number | null) =>
  remaining === null || remaining <= 0 ? null : Math.ceil(remaining / 1000);

interface CountdownProps {
  retryAt: number | Date | null;
  label: ConnectionNoticeLabels["retryIn"];
}

/** Never announced: a screen reader would talk every second. */
function Countdown({ retryAt, label }: CountdownProps) {
  const seconds = secondsOf(useDeadline(retryAt).remaining);
  if (seconds === null) return null;
  return (
    <span data-slot="connection-notice-countdown" aria-live="off" className="tabular-nums">
      {label(seconds)}
    </span>
  );
}

const TOAST = "glowyx-connection-notice";

/**
 * Says that the connection is gone, when it tries again, and that it is back. Put one into the layout,
 * inside no box with a transform. Until there is something to say it draws nothing.
 */
export const ConnectionNotice = forwardRef<HTMLElement, ConnectionNoticeProps>(
  function ConnectionNotice(
    {
      ping,
      interval,
      connection: given,
      status: ownStatus,
      retryAt: ownRetryAt = null,
      onRetry,
      variant = "pill",
      position = "top",
      graceMs = 2000,
      backForMs = 3000,
      pendingChanges = 0,
      target,
      labels: ownLabels,
      children,
      className,
      ...props
    },
    ref,
  ) {
    const labels = { ...words, ...ownLabels };
    const isOwn = ownStatus !== undefined;
    const found = useConnection({ ping, interval, enabled: !isOwn && !given });
    const connection = given ?? found;
    const browserIsOffline = useBrowserIsOffline();

    // A first check is no outage yet. One that follows an outage is a try to end it.
    const [wasOut, setWasOut] = useState(false);
    const isOut = isOwn
      ? ownStatus !== "online"
      : connection.status === "offline" || (connection.status === "checking" && wasOut);
    if (isOut !== wasOut) setWasOut(isOut);

    const phase = useShown(isOut, graceMs, backForMs);
    const isFirst = useIsFirst(phase !== "none", target);
    let now: Exclude<ConnectionNoticeStatus, "back"> = browserIsOffline ? "offline" : "unreachable";
    if (isOwn) now = ownStatus === "online" ? "offline" : ownStatus;
    else if (connection.status === "checking") now = "reconnecting";
    const status: ConnectionNoticeStatus | null =
      phase === "none" || !isFirst ? null : phase === "back" || !isOut ? "back" : now;

    const retryAt = isOwn ? ownRetryAt : connection.retryAt;
    const canRetry =
      status !== null &&
      status !== "back" &&
      (isOwn ? onRetry !== undefined : Boolean(ping ?? given));
    /** Somebody has pressed the button, and wants to hear what comes of it. */
    const pressed = useRef(false);
    const retry = useStableCallback(() => {
      pressed.current = true;
      if (isOwn) onRetry?.();
      else void connection.check();
    });

    // The Toaster reads its toasts by itself.
    const isToast = variant === "toast" && !children;
    const { announce, region } = useAnnounce({ delay: 100 });
    const isBack = status === "back";
    const isShown = status !== null;
    const spoken = useRef<ConnectionNoticeStatus | null>(null);
    const say = useStableCallback(() => {
      const isTry = status === "reconnecting";
      // Each outage is said once, and not again with every try that a WebSocket makes.
      const isNews = isTry ? spoken.current === null : spoken.current !== status;
      if (status !== null && (isNews || pressed.current) && !isToast) {
        const waits = !isBack && !isTry && pendingChanges > 0;
        announce(
          waits ? `${labels[status]}. ${labels.pendingChanges(pendingChanges)}` : labels[status],
        );
      }
      if (!isTry) pressed.current = false;
      if (!isTry || spoken.current === null) spoken.current = status;
    });
    // biome-ignore lint/correctness/useExhaustiveDependencies: it speaks when the status changes, and then only
    useEffect(() => say(), [status, say]);

    const root = useRef<HTMLSpanElement>(null);
    useFocusHandover(root, `${isShown} ${isBack}`, () => {
      const main = root.current?.ownerDocument.querySelector<HTMLElement>("main,[role=main]");
      if (main) focusTarget(main);
      return null;
    });

    /** Somebody has closed the toast: it comes back only with good news. */
    const closed = useRef(false);
    const onClose = () => {
      closed.current = true;
    };
    const showAgain = useRef(() => {});
    const showToast = useStableCallback(() => {
      if (status === null) closed.current = false;
      if (!isToast || status === null || (closed.current && !isBack)) return;
      if (isBack) {
        toast.success(labels.back, { id: TOAST, timeout: backForMs });
        return;
      }
      const Icon = icons[status];
      const description = (pendingChanges > 0 || retryAt !== null) && (
        <>
          {pendingChanges > 0 && labels.pendingChanges(pendingChanges)}
          {pendingChanges > 0 && retryAt !== null && <br />}
          <Countdown retryAt={retryAt} label={labels.retryIn} />
        </>
      );
      toast.warning(labels[status], {
        id: TOAST,
        timeout: 0,
        icon: <Icon />,
        description,
        onClose,
        ...(canRetry && {
          action: {
            label: labels.retry,
            onClick: () => {
              retry();
              // A button closes its toast unless that is shown again. What comes of the try follows.
              showAgain.current();
            },
          },
        }),
      });
    });
    useEffect(() => {
      showAgain.current = showToast;
    }, [showToast]);
    const due = retryAt === null ? null : Number(retryAt);
    // biome-ignore lint/correctness/useExhaustiveDependencies: what the toast says depends on these
    useEffect(() => showToast(), [isToast, status, due, pendingChanges, canRetry, showToast]);
    useEffect(() => {
      if (!isToast || !isShown) return;
      return () => {
        toast.dismiss(TOAST);
        // That was us, and nobody who wants to be left alone.
        closed.current = false;
      };
    }, [isToast, isShown]);

    return (
      <span ref={root} data-slot="connection-notice-root" className="contents">
        <span data-slot="connection-notice-announcer" className="fixed">
          {region}
        </span>
        {status !== null &&
          (children ? (
            <Custom {...{ status, retryAt, retry: canRetry ? retry : null, children }} />
          ) : (
            !isToast && (
              <Notice
                {...props}
                ref={ref}
                {...{ status, variant, position, target, labels, pendingChanges, className }}
                retryAt={isBack ? null : retryAt}
                onRetry={canRetry ? retry : undefined}
              />
            )
          ))}
      </span>
    );
  },
);

function Custom({
  retryAt,
  children,
  ...context
}: Omit<ConnectionNoticeContext, "secondsLeft"> & {
  retryAt: number | Date | null;
  children: NonNullable<ConnectionNoticeOwnProps["children"]>;
}) {
  const seconds = secondsOf(useDeadline(context.status === "back" ? null : retryAt).remaining);
  return children({ ...context, secondsLeft: seconds });
}

const tones = {
  offline: "warning",
  unreachable: "warning",
  reconnecting: "default",
  degraded: "warning",
  back: "success",
} as const;

const places = {
  // Under what is fixed to the edge already, such as the header, and clear of a phone's camera.
  top: "top-[calc(max(var(--glowyx-inset-top,0px),env(safe-area-inset-top,0px))+0.75rem)] starting:translate-x-0 starting:-translate-y-2",
  bottom:
    "bottom-[calc(max(var(--glowyx-inset-bottom,0px),env(safe-area-inset-bottom,0px))+0.75rem)] starting:translate-x-0 starting:translate-y-2",
};

type NoticeProps = Omit<ComponentPropsWithoutRef<"section">, "children"> &
  Required<Pick<ConnectionNoticeOwnProps, "variant" | "position" | "pendingChanges" | "retryAt">> &
  Pick<ConnectionNoticeOwnProps, "target"> & {
    status: ConnectionNoticeStatus;
    labels: ConnectionNoticeLabels;
    onRetry: (() => void) | undefined;
  };

const Notice = forwardRef<HTMLElement, NoticeProps>(function Notice(
  {
    status,
    variant,
    position,
    target,
    labels,
    pendingChanges = 0,
    retryAt = null,
    onRetry,
    ...rest
  },
  ref,
) {
  const { className, ...props } = rest;
  const Icon = icons[status];
  const waits = status !== "back" && pendingChanges > 0;
  const text = (
    <>
      <span data-slot="connection-notice-status" className="font-medium">
        {labels[status]}
      </span>
      {waits && (
        <span data-slot="connection-notice-pending">{labels.pendingChanges(pendingChanges)}</span>
      )}
      <Countdown retryAt={retryAt} label={labels.retryIn} />
    </>
  );
  const button = onRetry && (
    <Button
      variant="link"
      size="sm"
      loading={status === "reconnecting"}
      onClick={() => onRetry()}
      className="h-6 px-1 text-[length:inherit]"
    >
      {labels.retry}
    </Button>
  );
  if (variant === "bar") {
    return (
      <Banner
        ref={ref}
        // Without it the server's first page would wait for what the browser remembers.
        defaultOpen
        {...props}
        className={className}
        data-status={status}
        tone={tones[status]}
        variant="soft"
        size="sm"
        align="center"
        position={position}
        target={target}
        icon={<Icon />}
        label={props["aria-label"] ?? labels.region}
        toneLabel={null}
      >
        <BannerContent>
          <span data-slot="connection-notice-text" className="flex flex-wrap gap-x-2">
            {text}
          </span>
        </BannerContent>
        {button && <BannerActions>{button}</BannerActions>}
      </Banner>
    );
  }
  return (
    <section
      ref={ref as ForwardedRef<HTMLElement>}
      aria-label={labels.region}
      {...props}
      data-slot="connection-notice"
      data-status={status}
      className={cn(
        "fixed inset-x-4 z-50 mx-auto flex w-fit max-w-md items-start gap-2 rounded-[min(1.25rem,calc(var(--radius)*4))] border border-border bg-popover py-1.5 ps-2 pe-4 text-[0.8125rem] text-popover-foreground leading-6 print:hidden",
        popupClasses.shadow,
        "transition-[opacity,translate] duration-150 ease-out motion-reduce:transition-none starting:opacity-0",
        places[position ?? "top"],
        className,
      )}
    >
      <span
        data-slot="connection-notice-icon"
        aria-hidden="true"
        className={cn(statusChip, statusClasses[tones[status]])}
      >
        <Icon />
      </span>
      <span
        data-slot="connection-notice-text"
        className="wrap-break-word flex min-w-0 flex-wrap items-center gap-x-2 [&>span:where(:not(:first-child))]:text-muted-foreground"
      >
        {text}
        {button}
      </span>
    </section>
  );
});
