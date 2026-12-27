"use client";

import { LogOutIcon } from "lucide-react";
import {
  forwardRef,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useDeadline } from "../../hooks/use-deadline.js";
import { useIdle } from "../../hooks/use-idle.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { usePageVisible } from "../../hooks/use-page-visible.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { formatDuration } from "../../lib/duration-format.js";
import { formatClock } from "../../lib/media-time.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { Alert, AlertDescription } from "./alert.js";
import {
  AlertDialog,
  AlertDialogContent,
  type AlertDialogContentProps,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./alert-dialog.js";
import { Button } from "./button.js";
import { CircularProgress, CircularProgressValue } from "./circular-progress.js";

/** A moment: a time stamp in milliseconds, a `Date`, or a text with its zone, such as `"2026-12-24T14:00:00Z"`. */
export type SessionMoment = number | string | Date;

/** The new end of the session, or nothing when it comes through `expiresAt` or isn't known. */
// biome-ignore lint/suspicious/noConfusingVoidType: it is what a handler returns that returns nothing
type NextEnd = SessionMoment | null | undefined | void;

export interface SessionTimeoutLabels {
  /** The button that keeps the session. Default `"Stay signed in"`. */
  extend: string;
  /** The button that ends it. Default `"Sign out now"`. */
  signOut: string;
  /** Shown when `onExtend`, `onSignOut` or `onSignIn` fails. Default `"Something went wrong. Try again."`. */
  failed: string;
  /** Said to screen readers as the time runs out. Default: `"1 minute left before you are signed out"`. */
  timeLeft: (time: string) => string;
  /** The title of the browser's tab while it is in the background. Default `"Signing out soon"`. */
  tabTitle: string;
  /** Names the window afterwards. Default `"You were signed out"`. */
  expiredTitle: string;
  /** The text under it. Default `"This page is still as you left it. Sign in again to go on."`. */
  expiredDescription: string;
  /** The button in it. Default `"Sign in again"`. */
  signIn: string;
}

export interface SessionTimeoutOwnProps {
  /** When the session ends, as the server says. A later one closes the warning, and `null` means that it has no end. */
  expiresAt?: SessionMoment | null | undefined;
  /**
   * Ends the session after so many minutes in which nobody has pressed, typed, scrolled or moved the
   * mouse, in any tab. Together with `expiresAt`, whichever comes first. `0` is no limit.
   */
  idle?: number | undefined;
  /**
   * How long before the end it warns, in seconds: 20 or more, as people need the time to answer. A
   * session that is hardly longer is warned about halfway. Default `120`.
   */
  warnBefore?: number | undefined;
  /**
   * Asks the server for more time. Needed with `expiresAt`: return the new end, or a promise of it, or
   * pass a later `expiresAt`. While it runs the button loads. When it throws, people can try again.
   */
  onExtend?: (() => NextEnd | Promise<NextEnd>) | undefined;
  /**
   * Signs out at once. Without it there is no button for it. Afterwards the window says so, unless you
   * change `expiresAt` meanwhile, such as to `null`.
   */
  onSignOut?: (() => unknown) | undefined;
  /** Called once when the session is over, but not in the tab where somebody pressed Sign out now. */
  onExpire?: (() => void) | undefined;
  /**
   * Signs in again while the page stays, such as in a window of its own. Return the new end, as in
   * `onExtend`. Without it the button loads the page anew.
   */
  onSignIn?: (() => NextEnd | Promise<NextEnd>) | undefined;
  /**
   * Tabs of the same site with the same name share activity and the answer. `null` keeps this tab to
   * itself. Default `"glowyx-session"`.
   */
  channel?: string | null | undefined;
  /** A ring that empties, or only the time in the text. Default `"ring"`. */
  timer?: "ring" | "text" | undefined;
  /** Names the warning. Default `"Are you still there?"`. */
  title?: ReactNode | undefined;
  /** The text of the warning, or a function that gets the time left in words, such as "2 minutes". */
  description?: ReactNode | ((time: string) => ReactNode) | undefined;
  /**
   * What stands in the window once the session is over, in place of its text and button, such as a form
   * to sign in. A function gets `renew`: call it with the new end to go on.
   */
  expired?: ReactNode | ((renew: (expiresAt?: NextEnd) => void) => ReactNode) | undefined;
  /** Default: the visitor's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** The other words. */
  labels?: Partial<SessionTimeoutLabels> | undefined;
}

export type SessionTimeoutProps = SessionTimeoutOwnProps &
  Omit<AlertDialogContentProps, keyof SessionTimeoutOwnProps | "children">;

const defaultLabels: SessionTimeoutLabels = {
  extend: "Stay signed in",
  signOut: "Sign out now",
  failed: "Something went wrong. Try again.",
  timeLeft: (time) => `${time} left before you are signed out`,
  tabTitle: "Signing out soon",
  expiredTitle: "You were signed out",
  expiredDescription: "This page is still as you left it. Sign in again to go on.",
  signIn: "Sign in again",
};
const describe = (time: string): ReactNode =>
  `To keep your account safe, you will be signed out in ${time}.`;

const MINUTE = 60_000;
/** WCAG 2.2.1: people have at least 20 seconds to ask for more time. */
const LEAST = 20_000;
/** Somebody who pressed in the last second waits so long for the server's answer. */
const GRACE = 10_000;

function stampOf(moment: NextEnd): number | null {
  const stamp = moment == null ? Number.NaN : new Date(moment as SessionMoment).getTime();
  return Number.isFinite(stamp) ? stamp : null;
}

/** How long before its end a new session is warned about: a short one not at once. */
const leadOf = (warn: number, length: number) => Math.min(warn, Math.max(LEAST, length / 2));
const leadUntil = (warn: number, end: number | null) =>
  end === null ? warn : leadOf(warn, end - Date.now());

/** Minutes, and steps of 20 seconds in the last one. */
const stepOf = (left: number) =>
  left > MINUTE ? Math.ceil(left / MINUTE) * 60 : Math.max(1, Math.ceil(left / LEAST)) * 20;

/**
 * What the tabs tell each other. `stay`: somebody is there, or has just opened the page. `end`: the
 * server gave a later end. `out`: somebody signed out.
 */
type News = { type: "stay" | "end" | "out"; end?: number | null };

function useTabs(name: string | null, onNews: (news: News) => void) {
  const tabs = useRef<BroadcastChannel | null>(null);
  const hear = useStableCallback(onNews);
  useEffect(() => {
    if (name === null || typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(name);
    channel.onmessage = ({ data }) => hear(data as News);
    tabs.current = channel;
    return () => {
      tabs.current = null;
      channel.close();
    };
  }, [name, hear]);
  return useCallback(
    (news: News) => {
      if (tabs.current || name === null || typeof BroadcastChannel === "undefined") {
        tabs.current?.postMessage(news);
        return;
      }
      // Signing out has taken this component off the page already.
      const channel = new BroadcastChannel(name);
      channel.postMessage(news);
      channel.close();
    },
    [name],
  );
}

type Phase = "quiet" | "warning" | "expired";

/**
 * Warns before a session ends and keeps it with one press. Render it once, in the part of the app
 * that people see signed in. It draws nothing until the warning.
 */
export const SessionTimeout = forwardRef<HTMLDivElement, SessionTimeoutProps>(
  function SessionTimeout(
    {
      expiresAt,
      idle,
      warnBefore = 120,
      onExtend,
      onSignOut,
      onExpire,
      onSignIn,
      channel = "glowyx-session",
      timer = "ring",
      title = "Are you still there?",
      description = describe,
      expired,
      locale,
      labels,
      ...props
    },
    forwardedRef,
  ) {
    const words = { ...defaultLabels, ...labels };
    const warn = Math.max(LEAST, warnBefore * 1000 || 0);

    const given = stampOf(expiresAt);
    const [session, setSession] = useState({ given, end: given, lead: warn, out: false });
    if (session.given !== given) {
      // Longer than before, it is a new session. Else little may be left of an old one, as after a reload.
      const isLonger = given !== null && session.end !== null && given > session.end;
      const lead = isLonger ? leadUntil(warn, given) : warn;
      setSession({ given, end: given, lead, out: false });
    }

    const isTimed = idle !== undefined && idle > 0;
    const span = isTimed ? Math.max(1000, idle * MINUTE) : 0;
    const idleLead = leadOf(warn, span);
    /** The last sign of life, once it is so long ago that the warning is due. */
    const [since, setSince] = useState<number | null>(null);
    useIdle(Math.max(0, span - idleLead), {
      enabled: isTimed,
      tabs: channel ?? undefined,
      onIdle: setSince,
    });

    const idleEnd = !isTimed || since === null ? null : since + span;
    const isIdle = idleEnd !== null && (session.end === null || idleEnd < session.end);
    const end = isIdle ? idleEnd : session.end;
    const lead = isIdle ? idleLead : session.lead;

    type Act = "extend" | "signOut" | "signIn";
    const [act, setAct] = useState<Act>("extend");
    /** `expiresAt` as it was when the button was pressed. */
    const before = useRef(given);
    const work = useAsyncAction<NextEnd, [Act]>(
      async (_, act) => {
        if (act === "signOut") await onSignOut?.();
        else return await (act === "extend" ? onExtend : onSignIn)?.();
      },
      {
        onSuccess: (next, act) => {
          if (act === "signOut") {
            const { current } = before;
            // An app that has changed the end meanwhile shows by itself that nobody is signed in.
            setSession((last) => (last.given === current ? { ...last, out: true } : last));
            tell({ type: "out" });
          } else renew(next);
        },
      },
    );
    const run = (next: Act) => {
      // An extension that never answered mustn't stand in the way of signing in.
      if (next === "signIn" && act !== "signIn") work.cancel();
      before.current = given;
      setAct(next);
      void work.run(next);
    };

    const over = useStableCallback(onExpire);
    const grace = work.pending && act === "extend" ? GRACE : 0;
    const clock = useDeadline(end === null || session.out ? null : end + grace, {
      onExpire: over,
      // Seldom while there is time, and each second of the warning.
      tick: (rest) => (rest - grace > lead ? lead : 1000),
    });
    const left = clock.remaining === null ? null : Math.max(0, clock.remaining - grace);
    let phase: Phase = "quiet";
    if (session.out || clock.expired) phase = "expired";
    else if (left !== null && left <= lead) phase = "warning";

    /** Goes on until `next`, or as `expiresAt` says. */
    const goOn = (next: number | null) => {
      setSince(null);
      setSession((last) => ({
        ...last,
        out: false,
        ...(next !== null && { end: next, lead: leadUntil(warn, next) }),
      }));
      work.reset();
    };
    const renew = (moment?: NextEnd) => {
      const next = stampOf(moment);
      goOn(next);
      tell({ type: "stay", end: next });
    };
    const tell = useTabs(channel, ({ type, end: next = null }) => {
      if (type === "out") {
        if (phase !== "expired") over();
        setSession((last) => ({ ...last, out: true }));
        return;
      }
      // Another tab may still know an older end than this one.
      const isLater = next !== null && next > Date.now() && next > (session.end ?? 0);
      if (type === "stay") goOn(isLater ? next : null);
      else if (isLater) goOn(next);
    });

    // Opening the page is a sign of life, and its server has just said when the session ends.
    const isNew = useRef(true);
    useEffect(() => {
      tell({ type: isNew.current ? "stay" : "end", end: given });
      isNew.current = false;
    }, [given, tell]);

    // What the window shows stays while it fades out.
    const [shown, setShown] = useState<{ phase: Phase; left: number }>({ phase, left: 0 });
    if (phase !== "quiet" && (shown.phase !== phase || shown.left !== (left ?? 0))) {
      setShown({ phase, left: left ?? 0 });
    }
    const isOver = shown.phase === "expired";
    const step = stepOf(shown.left);
    const time = formatDuration(step, { locale });

    const isVisible = usePageVisible();
    const tabTitle = { quiet: "", warning: words.tabTitle, expired: words.expiredTitle }[phase];
    useEffect(() => {
      if (!tabTitle || isVisible) return;
      const before = document.title;
      document.title = tabTitle;
      return () => {
        // Unless the app has written another one since.
        if (document.title === tabTitle) document.title = before;
      };
    }, [tabTitle, isVisible]);

    const polite = useAnnounce();
    const atOnce = useAnnounce({ delay: 0, politeness: "assertive" });
    /** What was said last: the window's own text when it opened, and then each step. */
    const said = useRef<number | "expired" | null>(null);
    const isLast = step <= LEAST / 1000;
    const news = phase === "quiet" ? null : phase === "expired" ? phase : step;
    const say = useStableCallback((now: number | "expired") => {
      if (now === "expired") atOnce.announce(words.expiredTitle);
      else (isLast ? atOnce : polite).announce(words.timeLeft(time));
    });
    useEffect(() => {
      const isFirst = said.current === null;
      if (said.current === news) return;
      said.current = news;
      if (!isFirst && news !== null) say(news);
    }, [news, say]);

    const root = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(root, forwardedRef);
    const main = useRef<HTMLElement>(null);
    useEffect(() => {
      const box = root.current;
      if (!isOver || !box) return;
      const { activeElement } = box.getRootNode() as Document | ShadowRoot;
      // The button that had the focus has just gone.
      if (activeElement === null || !box.contains(activeElement)) {
        (main.current ?? tabbableIn(box)[0] ?? box).focus();
      }
    }, [isOver]);

    const mainButton = {
      ref: main as RefObject<HTMLElement>,
      loading: work.pending && act === (isOver ? "signIn" : "extend"),
    };
    const failure = work.error != null && !work.pending && (
      <Alert variant="error" size="sm">
        <AlertDescription>{words.failed}</AlertDescription>
      </Alert>
    );

    return (
      <AlertDialog
        open={phase !== "quiet"}
        onOpenChange={(_, details) => {
          details.cancel();
          if (phase === "warning") run("extend");
        }}
        onOpenChangeComplete={(open) => {
          if (!open) work.reset();
        }}
      >
        <AlertDialogContent
          initialFocus={main}
          data-phase={shown.phase}
          {...props}
          ref={ref}
          onKeyDown={(event) => {
            props.onKeyDown?.(event);
            // A dialog under this one hears Escape too, and would close with what was typed into it.
            if (event.key !== "Escape" || event.defaultPrevented) return;
            event.stopPropagation();
            if (phase === "warning") run("extend");
          }}
        >
          <div data-slot="session-timeout-head" className="flex flex-wrap items-start gap-4">
            {isOver ? (
              <span
                data-slot="session-timeout-icon"
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground forced-colors:border [&>svg]:size-5"
              >
                <LogOutIcon data-slot="session-timeout-out" className="rtl:rotate-180" />
              </span>
            ) : (
              timer === "ring" && (
                // The text says the time, and says it seldom.
                <span
                  data-slot="session-timeout-timer"
                  aria-hidden="true"
                  className="flex shrink-0"
                >
                  <CircularProgress
                    tone="warning"
                    value={shown.left}
                    max={lead}
                    aria-label={time}
                    showTrack
                  >
                    <CircularProgressValue>
                      {() => formatClock(Math.ceil(shown.left / 1000))}
                    </CircularProgressValue>
                  </CircularProgress>
                </span>
              )
            )}
            {/* Under the ring where it would be narrower than this, as with large text on a phone. */}
            <AlertDialogHeader className="min-w-[min(9rem,100%)] flex-1">
              <AlertDialogTitle>{isOver ? words.expiredTitle : title}</AlertDialogTitle>
              {!isOver && (
                <AlertDialogDescription render={<div />} className="text-pretty">
                  {typeof description === "function" ? description(time) : description}
                </AlertDialogDescription>
              )}
              {isOver && expired === undefined && (
                <AlertDialogDescription>{words.expiredDescription}</AlertDialogDescription>
              )}
            </AlertDialogHeader>
          </div>
          {failure}
          {!isOver && (
            <AlertDialogFooter>
              {onSignOut && (
                <Button
                  variant="outline"
                  loading={work.pending && act === "signOut"}
                  disabled={work.pending}
                  focusableWhenDisabled
                  onClick={() => run("signOut")}
                >
                  {words.signOut}
                </Button>
              )}
              <Button
                {...mainButton}
                disabled={work.pending}
                focusableWhenDisabled
                onClick={() => run("extend")}
              >
                {words.extend}
              </Button>
            </AlertDialogFooter>
          )}
          {isOver &&
            (expired === undefined ? (
              <AlertDialogFooter>
                <Button
                  {...mainButton}
                  onClick={() => (onSignIn ? run("signIn") : window.location.reload())}
                >
                  {words.signIn}
                </Button>
              </AlertDialogFooter>
            ) : typeof expired === "function" ? (
              expired(renew)
            ) : (
              expired
            ))}
          {polite.region}
          {atOnce.region}
        </AlertDialogContent>
      </AlertDialog>
    );
  },
);
