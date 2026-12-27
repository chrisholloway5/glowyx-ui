"use client";

import { cn } from "cn";
import {
  BellIcon,
  CameraIcon,
  ClipboardIcon,
  type LucideIcon,
  MapPinIcon,
  MicIcon,
  VideoIcon,
} from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDismissed } from "../../hooks/use-dismissed.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { cardClasses } from "../../lib/card-classes.js";
import { Button } from "./button.js";
import { Callout, CalloutContent } from "./callout.js";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./dialog.js";

/** What a page can ask a browser for. */
export type PermissionName =
  | "notifications"
  | "geolocation"
  | "camera"
  | "microphone"
  | "camera-and-microphone"
  | "clipboard-read";

/** What comes with a yes: the stream, the position or the text. */
export interface PermissionResults {
  notifications: "granted";
  geolocation: GeolocationPosition;
  camera: MediaStream;
  microphone: MediaStream;
  "camera-and-microphone": MediaStream;
  "clipboard-read": string;
}

/** `unknown`: nobody has looked yet, or this browser tells only when it is asked. */
export type PermissionStatusName = "unknown" | "prompt" | "granted" | "denied" | "unsupported";

/**
 * Why it can't work here. `insecure`: the page has no HTTPS. `frame`: the page around this one doesn't
 * pass it on. `home-screen`: an iPhone gives it only to a page on the home screen. `browser`: this
 * browser doesn't have it.
 */
export type PermissionObstacle = "insecure" | "frame" | "home-screen" | "browser";

/** Whose settings the help describes. */
export type PermissionBrowser = "chromium" | "firefox" | "safari" | "ios";

export interface PermissionAnswer<Name extends PermissionName = PermissionName> {
  /** How it stands now. `prompt` after a question that was closed without an answer. */
  state: PermissionStatusName;
  /** What came with a yes. A stream is missing when the component was gone by then: it is stopped. */
  result?: PermissionResults[Name] | undefined;
  /** What went wrong without a no, such as a camera that another app uses. */
  error?: unknown | undefined;
}

interface Found {
  state: PermissionStatusName;
  obstacle: PermissionObstacle | undefined;
}

/** The browser's own names. Some browsers don't know all of them. */
const queryNames: Record<PermissionName, readonly string[]> = {
  notifications: ["notifications"],
  geolocation: ["geolocation"],
  camera: ["camera"],
  microphone: ["microphone"],
  "camera-and-microphone": ["camera", "microphone"],
  "clipboard-read": ["clipboard-read"],
};

const isMedia = (name: PermissionName) => name.startsWith("camera") || name === "microphone";

/** Whether the page is shown inside one from another place. */
function isForeignFrame(): boolean {
  try {
    return window.top !== window && !window.top?.location.href;
  } catch {
    // Not even its address may be read.
    return true;
  }
}

/** An iPhone or an iPad, which says that it is a Mac. */
const isAppleTouch = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

type Policy = { allowsFeature: (feature: string) => boolean };

function obstacleTo(name: PermissionName): PermissionObstacle | undefined {
  if (window.isSecureContext === false) return "insecure";
  if (name === "notifications") {
    if (isForeignFrame()) return "frame";
    if ("Notification" in window) return undefined;
    return isAppleTouch() ? "home-screen" : "browser";
  }
  const page = document as { permissionsPolicy?: Policy; featurePolicy?: Policy };
  const policy = page.permissionsPolicy ?? page.featurePolicy;
  if (policy && !queryNames[name].every((feature) => policy.allowsFeature(feature))) {
    return isForeignFrame() ? "frame" : "browser";
  }
  const isThere = isMedia(name)
    ? navigator.mediaDevices?.getUserMedia
    : name === "geolocation"
      ? navigator.geolocation
      : navigator.clipboard?.readText;
  return isThere ? undefined : "browser";
}

/** The browser's lists of permissions, those that it has. */
function listsOf(name: PermissionName): Promise<(PermissionStatus | undefined)[]> {
  return Promise.all(
    queryNames[name].map(async (one) => {
      try {
        return await navigator.permissions.query({ name: one as globalThis.PermissionName });
      } catch {
        return undefined;
      }
    }),
  );
}

async function look(name: PermissionName): Promise<Found> {
  const obstacle = obstacleTo(name);
  if (obstacle) return { state: "unsupported", obstacle };
  // Its own word is right in every browser, while Safari's list always says "prompt".
  if (name === "notifications") {
    const { permission } = Notification;
    return { state: permission === "default" ? "prompt" : permission, obstacle };
  }
  const states = (await listsOf(name)).map((list) => list?.state);
  if (states.includes("denied")) {
    // A browser that can't be asked for the frame's rules says no for the frame as for the person.
    const isFrame = isForeignFrame() && !("featurePolicy" in document);
    return isFrame
      ? { state: "unsupported", obstacle: "frame" }
      : { state: "denied", obstacle: undefined };
  }
  if (states.includes(undefined)) return { state: "unknown", obstacle };
  return { state: states.includes("prompt") ? "prompt" : "granted", obstacle };
}

/** Makes the browser put its question. Only ever from a press. */
function ask(name: PermissionName, constraints?: MediaStreamConstraints): Promise<unknown> {
  if (name === "notifications") {
    return Notification.requestPermission().then((answer) => {
      if (answer !== "granted") throw new DOMException("No notifications", "NotAllowedError");
      return answer;
    });
  }
  if (name === "geolocation") {
    return new Promise((done, fail) => navigator.geolocation.getCurrentPosition(done, fail));
  }
  if (name === "clipboard-read") return navigator.clipboard.readText();
  return navigator.mediaDevices.getUserMedia(
    constraints ?? { video: name !== "microphone", audio: name !== "camera" },
  );
}

/** A no, and not a camera that is missing or a place that can't be found. */
function isRefusal(error: unknown): boolean {
  const { name, code } = (error ?? {}) as { name?: string; code?: number };
  return name === "NotAllowedError" || (name === undefined && code === 1);
}

function stop(result: unknown): void {
  if (typeof MediaStream === "undefined" || !(result instanceof MediaStream)) return;
  for (const track of result.getTracks()) track.stop();
}

export interface UsePermissionOptions {
  /** Which camera or microphone, as `getUserMedia` takes it. Default: any. */
  constraints?: MediaStreamConstraints | undefined;
}

export interface UsePermissionReturn<Name extends PermissionName = PermissionName> {
  state: PermissionStatusName;
  /** Why it can't work, when `state` is `"unsupported"`. */
  obstacle: PermissionObstacle | undefined;
  /** `false` on a server, and until the browser has been looked at. */
  known: boolean;
  /** Whether the browser's question is open. */
  pending: boolean;
  /** Makes the browser ask. Call it in a press only: a no can't be asked again. Never rejects. */
  request: () => Promise<PermissionAnswer<Name>>;
}

/**
 * How a permission stands, so that what needs it can be drawn in each state, and what makes the browser
 * ask for it. It follows changes in the browser's settings while the page is open.
 */
export function usePermission<Name extends PermissionName>(
  name: Name,
  { constraints }: UsePermissionOptions = {},
): UsePermissionReturn<Name> {
  const [found, setFound] = useState<(Found & { name: PermissionName }) | null>(null);
  // With its name, since another permission may be asked for while the browser's question is open.
  const [asking, setAsking] = useState<PermissionName | null>(null);
  const running = useRef<{ of: PermissionName; answer: Promise<PermissionAnswer<Name>> } | null>(
    null,
  );
  const isHere = useRef(false);

  const take = useStableCallback((now: Found, of: PermissionName) => {
    if (!isHere.current || of !== name) return;
    // A browser that doesn't tell knows nothing new: what was answered here still holds.
    setFound((last) => (now.state === "unknown" && last?.name === name ? last : { ...now, name }));
  });

  useEffect(() => {
    isHere.current = true;
    return () => {
      isHere.current = false;
    };
  }, []);

  useEffect(() => {
    let isCurrent = true;
    const read = () => void look(name).then((now) => isCurrent && take(now, name));
    read();
    const lists = listsOf(name);
    lists.then((all) => {
      if (isCurrent) for (const list of all) list?.addEventListener("change", read);
    });
    // Not every browser says when its settings change. People come back from them to the page.
    window.addEventListener("focus", read);
    return () => {
      isCurrent = false;
      window.removeEventListener("focus", read);
      lists.then((all) => {
        for (const list of all) list?.removeEventListener("change", read);
      });
    };
  }, [name, take]);

  const request = useStableCallback(() => {
    if (running.current?.of === name) return running.current.answer;
    const run = async (): Promise<PermissionAnswer<Name>> => {
      const obstacle = obstacleTo(name);
      if (obstacle) {
        take({ state: "unsupported", obstacle }, name);
        return { state: "unsupported" };
      }
      setAsking(name);
      try {
        const result = (await ask(name, constraints)) as PermissionResults[Name];
        take({ state: "granted", obstacle: undefined }, name);
        if (isHere.current) return { state: "granted", result };
        // Nobody is left to switch the camera off.
        stop(result);
        return { state: "granted" };
      } catch (error) {
        const now = await look(name);
        if (!isRefusal(error)) {
          take(now, name);
          return { state: now.state, error };
        }
        // After a no the browser's list still says "prompt" when the question was only closed. One
        // that has no list says so in its message, or not at all. "granted" is a no of the computer's.
        // Without a list for the clipboard a browser asks at each press, and keeps no answer.
        const isClosed =
          now.state === "prompt" ||
          (now.state === "unknown" &&
            (name === "clipboard-read" || /dismiss/i.test(String((error as Error).message))));
        const answer: Found =
          now.state === "unsupported"
            ? now
            : { state: isClosed ? "prompt" : "denied", obstacle: undefined };
        take(answer, name);
        return { state: answer.state };
      }
    };
    const mine = {
      of: name,
      answer: run().finally(() => {
        if (running.current === mine) running.current = null;
        setAsking((last) => (last === name ? null : last));
      }),
    };
    running.current = mine;
    return mine.answer;
  });

  const isKnown = found?.name === name;
  return {
    state: isKnown ? found.state : "unknown",
    obstacle: isKnown ? found.obstacle : undefined,
    known: isKnown,
    pending: asking === name,
    request,
  };
}

/** The words of a PermissionPrompt. */
export interface PermissionPromptLabels {
  /** The button that makes the browser ask. Default `"Allow"`. */
  allow: string;
  /** The button that puts it off. Default `"Not now"`. */
  later: string;
  /** The button under the help. Default `"Got it"`. */
  close: string;
  /** Said to screen readers after a yes. Default `"Notifications are allowed"`. */
  granted: (name: PermissionName) => string;
  /** Over the steps. Default `"This browser blocks notifications. To switch them on:"`. */
  denied: (name: PermissionName) => string;
  /** How to switch it on again, step by step. */
  steps: (name: PermissionName, browser: PermissionBrowser) => readonly string[];
  /** Why it can't work here. */
  unsupported: (name: PermissionName, obstacle: PermissionObstacle) => string;
  /** After a question that was closed. Default `"The browser got no answer. You can try again."`. */
  unanswered: string;
  /** When there was no no, but nothing came either. */
  failed: (name: PermissionName) => string;
}

/** What each is called in the words below: in a sentence, and in the browser's settings. */
const things: Record<PermissionName, { it: string; setting: string; icon: LucideIcon }> = {
  notifications: { it: "notifications", setting: "Notifications", icon: BellIcon },
  geolocation: { it: "your location", setting: "Location", icon: MapPinIcon },
  camera: { it: "the camera", setting: "Camera", icon: CameraIcon },
  microphone: { it: "the microphone", setting: "Microphone", icon: MicIcon },
  "camera-and-microphone": {
    it: "the camera and the microphone",
    setting: "Camera and Microphone",
    icon: VideoIcon,
  },
  "clipboard-read": { it: "the clipboard", setting: "Clipboard", icon: ClipboardIcon },
};

const words: PermissionPromptLabels = {
  allow: "Allow",
  later: "Not now",
  close: "Got it",
  granted: (name) => `You have allowed ${things[name].it}`,
  denied: (name) => `This browser blocks ${things[name].it} for this page. To allow it again:`,
  steps: (name, browser) => {
    const { setting } = things[name];
    const reload = "Reload this page.";
    if (browser === "ios" && name === "notifications") {
      return [
        "Open Settings on your device, then Notifications.",
        "Choose this app and allow them.",
      ];
    }
    return {
      chromium: ["Press the icon beside the address.", `Switch on ${setting}.`, reload],
      firefox: [
        "Press the icon beside the address.",
        `Take away the block beside ${setting}.`,
        reload,
      ],
      safari: [
        "Open the Safari menu, then Settings, then Websites.",
        `Choose ${setting} and allow this website.`,
        reload,
      ],
      ios: [
        "Press the icon beside the address, then Website Settings.",
        `Set ${setting} to Allow.`,
        reload,
      ],
    }[browser];
  },
  unsupported: (name, obstacle) =>
    ({
      insecure: `Browsers give ${things[name].it} only to pages with a secure address, one that begins with https.`,
      frame: `This page is shown inside another one, which doesn't pass on ${things[name].it}. Open it in a tab of its own.`,
      "home-screen":
        "On this device only pages on the home screen can send notifications. Press Share, then Add to Home Screen, and open it from there.",
      browser: `This browser doesn't give ${things[name].it} to this page. Try another one.`,
    })[obstacle],
  unanswered: "The browser got no answer. You can try again.",
  failed: (name) =>
    name === "geolocation"
      ? "Your location couldn't be found. Try again in a moment."
      : isMedia(name)
        ? `Nothing came from ${things[name].it}. Check that it is plugged in and that no other app uses it.`
        : "That didn't work. Try again.",
};

const subscribeToNothing = () => () => {};

function browserNow(): PermissionBrowser {
  if (isAppleTouch()) return "ios";
  if (/Firefox/.test(navigator.userAgent)) return "firefox";
  return /Chrom|Edg/.test(navigator.userAgent) ? "chromium" : "safari";
}

export interface PermissionPromptDetails {
  /** `granted`: a yes closes the one in a dialog. The others say how somebody closed it. */
  reason: "later-press" | "close-press" | "granted" | "dismiss";
  /** The browser's event, when there was one. */
  event: Event | undefined;
}

/** What a function as children gets. */
export interface PermissionPromptContext<Name extends PermissionName = PermissionName> {
  /** `asking`: the browser's question is open. */
  state: PermissionStatusName | "asking";
  obstacle: PermissionObstacle | undefined;
  /** Makes the browser ask. For a press only. */
  request: () => Promise<PermissionAnswer<Name>>;
  /** Puts it off, as the second button does. */
  later: () => void;
}

export interface PermissionPromptOwnProps<Name extends PermissionName = PermissionName> {
  /** What is asked for. */
  permission: Name;
  /** What people get out of it: `"Know when your order leaves"`. */
  title: ReactNode;
  /** Why it is needed, and what it isn't used for. */
  description?: ReactNode | undefined;
  /** Called after a yes to our question, with the stream, the position or the text. */
  onGranted?: ((result: PermissionResults[Name]) => void) | undefined;
  /** Called after a no. */
  onDenied?: (() => void) | undefined;
  /** Called when there was no no, but nothing came, such as from a camera that another app uses. */
  onError?: ((error: unknown) => void) | undefined;
  /** Which camera or microphone, as `getUserMedia` takes it. Default: any. */
  constraints?: MediaStreamConstraints | undefined;
  /** A card, a row without a surface of its own, or a dialog that you open. Default `"card"`. */
  variant?: "card" | "inline" | "dialog" | undefined;
  /** The size of the text and the icon. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Whether it is there, when you decide that. */
  open?: boolean | undefined;
  /** Whether it is there from the start. Default `true`, and `false` for a dialog. */
  defaultOpen?: boolean | undefined;
  /** Called when somebody puts it off or closes it. */
  onOpenChange?: ((open: boolean, details: PermissionPromptDetails) => void) | undefined;
  /** The key under which this browser remembers that it was put off. Without it, the next page asks again. */
  rememberAs?: string | undefined;
  /** For how many days it is put off. Default `14`. */
  askAgainAfter?: number | undefined;
  /** Shows one state, whatever the browser says: for a test, or a page that shows all of them. */
  state?: PermissionPromptContext["state"] | undefined;
  /** The reason that goes with `state="unsupported"`. */
  obstacle?: PermissionObstacle | undefined;
  /** The words, for another language. */
  labels?: Partial<PermissionPromptLabels> | undefined;
  /** What stands there once it is granted. A function draws all of it itself, in each state. */
  children?: ReactNode | ((context: PermissionPromptContext<Name>) => ReactNode) | undefined;
}

export type PermissionPromptProps<Name extends PermissionName = PermissionName> =
  PermissionPromptOwnProps<Name> &
    Omit<PartProps<"section">, keyof PermissionPromptOwnProps | "render">;

const sizeClasses = {
  sm: {
    text: "text-[0.8125rem] leading-5",
    gap: "gap-3",
    pad: "p-(--glowyx-permission-prompt-pad,--spacing(4))",
    chip: "size-8 [&>svg]:size-4",
  },
  md: {
    text: "text-sm leading-5",
    gap: "gap-4",
    pad: "p-(--glowyx-permission-prompt-pad,--spacing(5))",
    chip: "size-10 [&>svg]:size-5",
  },
};

/** The parts, which stand in a section or in a dialog. */
const boxClasses = "flex min-w-0 items-start";

/**
 * Says why, before the browser asks: a browser takes a no for good, and no page can ask again. Its own
 * question comes only after a press on Allow. After a no it says how to switch the thing on again, and
 * where it can't work, why.
 */
export const PermissionPrompt = forwardRef<HTMLElement, PermissionPromptProps>(
  function PermissionPrompt(
    {
      permission,
      title,
      description,
      onGranted,
      onDenied,
      onError,
      constraints,
      variant = "card",
      size = "md",
      open: openProp,
      defaultOpen = variant !== "dialog",
      onOpenChange,
      rememberAs,
      askAgainAfter = 14,
      state: stateProp,
      obstacle: obstacleProp,
      labels,
      children,
      className,
      ...props
    },
    ref,
  ) {
    const say = { ...words, ...labels };
    const titleId = useId();
    const { state, obstacle, known, pending, request } = usePermission(permission, { constraints });
    const browser = useSyncExternalStore(subscribeToNothing, browserNow, () => "chromium" as const);
    const { dismissed, known: isRead, dismiss } = useDismissed(rememberAs, { days: askAgainAfter });
    const [wanted, setOpen] = useControllableState<boolean, [PermissionPromptDetails]>({
      value: openProp,
      defaultValue: defaultOpen,
      onValueChange: onOpenChange,
      name: "open",
    });
    /** What came of the last question, where that isn't a state. */
    const [outcome, setOutcome] = useState<
      { of: PermissionName; text: string; failed: boolean } | undefined
    >(undefined);
    const note = outcome?.of === permission ? outcome : undefined;
    const { announce, region } = useAnnounce();

    const now = stateProp ?? (pending ? "asking" : state);
    const isOpen = wanted && isRead && !dismissed;

    const close = (reason: PermissionPromptDetails["reason"], event?: Event) => {
      setOpen(false, { reason, event });
      if (rememberAs && reason !== "granted") dismiss();
    };

    const place = useRef<HTMLSpanElement>(null);
    const help = useRef<HTMLDivElement>(null);
    const allow = useRef<HTMLElement>(null);
    /** The focus was here when the browser asked, and belongs here after the answer. */
    const [answered, setAnswered] = useState(0);
    const seenAnswer = useRef(0);
    useEffect(() => {
      if (pending || seenAnswer.current === answered) return;
      seenAnswer.current = answered;
      const active = document.activeElement;
      // Somebody who is elsewhere by now stays there.
      if (active && active !== document.body) return;
      (help.current ?? allow.current ?? place.current)?.focus({ preventScroll: true });
    }, [answered, pending]);

    const run = async () => {
      setOutcome(undefined);
      const answer = await request();
      setAnswered((count) => count + 1);
      if (answer.result !== undefined) {
        announce(say.granted(permission));
        if (variant === "dialog") close("granted");
        onGranted?.(answer.result);
      } else if (answer.error !== undefined) {
        const text = say.failed(permission);
        setOutcome({ of: permission, text, failed: true });
        announce(text);
        onError?.(answer.error);
      } else if (answer.state === "prompt") {
        setOutcome({ of: permission, text: say.unanswered, failed: false });
        announce(say.unanswered);
      } else if (answer.state === "denied") {
        announce(say.denied(permission));
        onDenied?.();
      }
      return answer;
    };

    const { text, gap, pad, chip } = sizeClasses[size];
    const Icon = things[permission].icon;
    const isDialog = variant === "dialog";
    const why = now === "unsupported" ? (obstacleProp ?? obstacle ?? "browser") : undefined;
    const isHelp = now === "denied" || why !== undefined;
    // A camera that fails is granted, and yet the question isn't settled.
    const isGranted = now === "granted" && !note?.failed;
    const titleClasses = cn("min-w-0 font-medium text-foreground", text);
    const textClasses = cn("text-muted-foreground", text);

    const actions = (
      <div
        data-slot="permission-prompt-actions"
        className={cn("flex flex-wrap items-center gap-2", variant !== "inline" && "mt-3")}
      >
        {isHelp ? (
          // Another element than Allow, which would keep the focus, and take a second press.
          <Button
            key="close"
            size="sm"
            variant="outline"
            onClick={(event) => close("close-press", event.nativeEvent)}
          >
            {say.close}
          </Button>
        ) : (
          <>
            <Button ref={allow} size="sm" loading={now === "asking"} onClick={() => void run()}>
              {say.allow}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={now === "asking"}
              onClick={(event) => close("later-press", event.nativeEvent)}
            >
              {say.later}
            </Button>
          </>
        )}
      </div>
    );

    const inside = (
      <>
        <span
          aria-hidden="true"
          data-slot="permission-prompt-icon"
          className={cn(
            "flex shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary [print-color-adjust:exact] forced-colors:border",
            chip,
          )}
        >
          <Icon />
        </span>
        <div
          data-slot="permission-prompt-body"
          className={cn(
            "wrap-break-word min-w-0 flex-1",
            variant === "inline" && "flex basis-64 flex-wrap items-center gap-x-4 gap-y-3",
          )}
        >
          <div
            data-slot="permission-prompt-text"
            className={cn("min-w-0", variant === "inline" && "flex-[1_1_16rem]")}
          >
            {isDialog ? (
              <DialogTitle className={cn(titleClasses, "pe-8 text-base")}>{title}</DialogTitle>
            ) : (
              <div id={titleId} data-slot="permission-prompt-title" className={titleClasses}>
                {title}
              </div>
            )}
            {!isHelp &&
              description != null &&
              (isDialog ? (
                <DialogDescription className={cn(textClasses, "mt-1")}>
                  {description}
                </DialogDescription>
              ) : (
                <div
                  data-slot="permission-prompt-description"
                  className={cn(textClasses, "mt-0.5")}
                >
                  {description}
                </div>
              ))}
            {!isHelp && note !== undefined && (
              <p data-slot="permission-prompt-note" className={cn("mt-2 text-foreground", text)}>
                {note.text}
              </p>
            )}
            {isHelp && (
              <Callout
                ref={help}
                tone="info"
                size="sm"
                // The one at the start of the prompt says enough, and a phone has no room for two.
                icon={null}
                tabIndex={-1}
                className="mt-3 outline-none"
              >
                <CalloutContent>
                  {why === undefined ? (
                    <>
                      <p>{say.denied(permission)}</p>
                      <ol>
                        {say.steps(permission, browser).map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ol>
                    </>
                  ) : (
                    <p>{say.unsupported(permission, why)}</p>
                  )}
                </CalloutContent>
              </Callout>
            )}
          </div>
          {actions}
        </div>
      </>
    );

    const isDrawn = typeof children !== "function" && isOpen && !isGranted;
    // Nothing before the browser has been looked at: whoever has said yes would see the question flash.
    const isReady = known || stateProp !== undefined;
    const section = usePart(
      "section",
      "permission-prompt",
      cn(boxClasses, gap, variant === "card" && [cardClasses, "flex-row", gap, pad], "w-full"),
      { ...props, className, children: inside },
      ref as ForwardedRef<HTMLElement>,
      { "aria-labelledby": titleId, "data-variant": variant, "data-size": size, "data-state": now },
    );

    return (
      <>
        {/* Always there, or what is said would be missed. After a yes the focus waits here. */}
        <span
          ref={place}
          tabIndex={-1}
          data-slot="permission-prompt-voice"
          className="fixed size-0 overflow-hidden outline-none"
        >
          {region}
        </span>
        {typeof children === "function"
          ? isOpen &&
            children({
              state: now,
              obstacle: why,
              request: run,
              later: () => close("later-press"),
            })
          : isGranted && children}
        {isDialog ? (
          <Dialog
            open={isDrawn && isReady}
            onOpenChange={(next, { event }) => {
              if (!next) close("dismiss", event);
            }}
          >
            <DialogContent
              ref={ref as ForwardedRef<HTMLDivElement>}
              closeLabel={isHelp ? say.close : say.later}
              data-variant={variant}
              data-size={size}
              data-state={now}
              className={cn(boxClasses, "flex-row", gap, "max-w-md", className as string)}
              {...props}
            >
              {inside}
            </DialogContent>
          </Dialog>
        ) : (
          isDrawn && isReady && section
        )}
      </>
    );
  },
) as <Name extends PermissionName>(
  props: PermissionPromptProps<Name> & RefAttributes<HTMLElement>,
) => ReactElement;
