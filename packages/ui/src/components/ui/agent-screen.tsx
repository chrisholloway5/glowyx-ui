"use client";

import { cn } from "cn";
import {
  ChevronDownIcon,
  ChevronLastIcon,
  HandIcon,
  ImageIcon,
  KeyboardIcon,
  LoaderCircleIcon,
  Maximize2Icon,
  RadioIcon,
  SquareIcon,
  Undo2Icon,
} from "lucide-react";
import {
  type ComponentProps,
  createContext,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  memo,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useElapsed } from "../../hooks/use-elapsed.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useStickToBottom } from "../../hooks/use-stick-to-bottom.js";
import { formatDate, formatTimeOfDay } from "../../lib/date-format.js";
import { formatDuration } from "../../lib/duration-format.js";
import { cobalt } from "../../lib/glow.js";
import { letterOf } from "../../lib/key-letter.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { isActive, type RunStatus, toRunStatus } from "../../lib/run-status.js";
import { epochOf, type InstantLike, type TimeZoneId, toWallTime } from "../../lib/time-zone.js";
import { BrowserFrame } from "./browser-frame.js";
import { Button } from "./button.js";
import {
  Collapsible,
  CollapsibleContent,
  type CollapsibleProps,
  CollapsibleTrigger,
} from "./collapsible.js";
import { ScrollBox } from "./scroll-box.js";
import { Status, type StatusProps } from "./status.js";

/** One thing the agent did. */
export interface AgentScreenAction {
  id: string;
  /** What it did, such as "Typed the postcode". It is also the words for its picture. */
  label: string;
  /** When: an ISO text with its zone, milliseconds or a Date. */
  time?: InstantLike | null | undefined;
  /** The address of the picture after it. With one, people can look at it. */
  src?: string | null | undefined;
}

/** Where the agent's pointer is, in the pixels of the remote screen. */
export interface AgentScreenPointer {
  x: number;
  y: number;
  /** Whether its button is down. */
  pressed?: boolean | undefined;
}

interface Modifiers {
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
}

/** What a person does on the screen while they are in control. Places are pixels of the remote screen. */
export type AgentScreenInput =
  | ({
      type: "pointerdown" | "pointermove" | "pointerup";
      x: number;
      y: number;
      /** The button that is down or was: 0 the main one, 1 the middle one, 2 the other one, -1 none. */
      button: number;
      /** `"mouse"`, `"touch"` or `"pen"`. */
      pointerType: string;
    } & Modifiers)
  | ({ type: "wheel"; x: number; y: number; deltaX: number; deltaY: number } & Modifiers)
  | ({
      type: "keydown" | "keyup";
      /** As the browser names them: `"a"`, `"Enter"`, and `"KeyA"`, `"Enter"`. */
      key: string;
      code: string;
      repeat: boolean;
    } & Modifiers)
  /** From the clipboard, a phone's keyboard or an input method, which have no keys to tell of. */
  | { type: "text"; text: string };

export interface AgentScreenLabels {
  /** Names the part that takes the keys. Default `"Remote screen"`. */
  screen: string;
  /** Read before the page's address. Default `` `Address: ${address}` ``. */
  address: (address: string) => string;
  /** The state in the bar. Default `"Connecting"`. */
  connecting: string;
  /** Default `"Working"`. */
  working: string;
  /** Default `"Waiting for you"`. */
  waiting: string;
  /** The agent's state while a person is in control. Default `"Paused"`. */
  paused: string;
  /** Default `"Done"`. */
  done: string;
  /** Default `"Failed"`. */
  failed: string;
  /** Default `"Stopped"`. */
  stopped: string;
  /** Before there is a picture. Default `"Waiting for the first picture"`. */
  firstPicture: string;
  /** Where none was kept, or it can't be loaded. Default `"There is no picture of this"`. */
  noPicture: string;
  /** On a picture that is more than five seconds old. Default `` `Picture from ${age} ago` ``. */
  age: (age: string) => string;
  /** Default `"The agent is in control"`. */
  agentControls: string;
  /** Default `"You are in control"`. */
  personControls: string;
  /** Before the run begins and when it has ended. Default `"Nobody is in control"`. */
  nobodyControls: string;
  /** Shown for `waiting` without a `request`. Default `"The agent needs your help"`. */
  request: string;
  /** How a keyboard gets out of the screen. Default `"Ctrl+Alt+Escape leaves the screen"`. */
  wayOut: string;
  /** Default `"Take over"`. */
  takeOver: string;
  /** Until `control` has changed. Default `"Asking the agent to let go"`. */
  takingOver: string;
  /** Default `"Hand back"`. */
  handBack: string;
  /** Until `control` has changed back. Default `"Handing back"`. */
  handingBack: string;
  /** While people look at an earlier action. Default `` `Earlier: ${label}` ``. */
  past: (label: string) => string;
  /** Default `"Back to live"`. */
  backToLive: string;
  /** The same button when the run has ended. Default `"Back to the end"`. */
  backToEnd: string;
  /** Default `"Stop"`. */
  stop: string;
  /** The button that brings up a phone's keyboard. Default `"Keyboard"`. */
  keyboard: string;
  /** The head of the log. Default `"No actions yet"`, `"1 action"`, `"12 actions"`. */
  actions: (count: number) => string;
}

const defaultLabels: AgentScreenLabels = {
  screen: "Remote screen",
  address: (address) => `Address: ${address}`,
  connecting: "Connecting",
  working: "Working",
  waiting: "Waiting for you",
  paused: "Paused",
  done: "Done",
  failed: "Failed",
  stopped: "Stopped",
  firstPicture: "Waiting for the first picture",
  noPicture: "There is no picture of this",
  age: (age) => `Picture from ${age} ago`,
  agentControls: "The agent is in control",
  personControls: "You are in control",
  nobodyControls: "Nobody is in control",
  request: "The agent needs your help",
  wayOut: "Ctrl+Alt+Escape leaves the screen",
  takeOver: "Take over",
  takingOver: "Asking the agent to let go",
  handBack: "Hand back",
  handingBack: "Handing back",
  past: (label) => `Earlier: ${label}`,
  backToLive: "Back to live",
  backToEnd: "Back to the end",
  stop: "Stop",
  keyboard: "Keyboard",
  actions: (count) =>
    count === 0 ? "No actions yet" : count === 1 ? "1 action" : `${count} actions`,
};

type Size = "sm" | "md" | "lg";
type Control = "agent" | "person";
type State = "connecting" | "agent" | "waiting" | "person" | "past" | "ended";

export interface AgentScreenOwnProps {
  /** Where the run is. `"waiting"` asks a person for help. Default `"running"`. */
  status?: RunStatus | undefined;
  /** The address of the latest picture. The one before stays until the new one can be drawn. */
  src?: string | null | undefined;
  /** What is on the screen now, in words. Only you can know. */
  alt?: string | undefined;
  /**
   * When the picture was taken. Default: when it arrived. One that is more than five seconds old says
   * so. `null` never does, for a service that sends a picture only when something has changed.
   */
  takenAt?: InstantLike | null | undefined;
  /** The width of the remote screen in its own pixels. Default `1280`. */
  width?: number | undefined;
  /** Its height. Default `800`. */
  height?: number | undefined;
  /** Where the agent's pointer is, in those pixels. */
  pointer?: AgentScreenPointer | null | undefined;
  /** The address of the page the agent is on. */
  address?: string | undefined;
  /** What the agent has done, the oldest first. */
  actions?: readonly AgentScreenAction[] | undefined;
  /** The id of the action that people look at, or `null` for the live screen. */
  value?: string | null | undefined;
  /** The one at the start. Default `null`. */
  defaultValue?: string | null | undefined;
  /** Runs when somebody looks at an earlier action or goes back to the live screen. */
  onValueChange?: ((value: string | null) => void) | undefined;
  /** Who is in control. Change it when your service has handed it over. Default `"agent"`. */
  control?: Control | undefined;
  /**
   * Shows the button to take over, and asks you to hand over control. The button waits until `control`
   * has changed. A promise that is rejected means no.
   */
  onControlChange?: ((control: Control) => unknown) | undefined;
  /** What a person does on the screen while they are in control. Pass it on and don't log it: it may be a password. */
  onInput?: ((input: AgentScreenInput) => void) | undefined;
  /** What the agent needs, shown while `status` is `"waiting"`. */
  request?: ReactNode | undefined;
  /** Shows a button that ends the run. It is busy until a promise that you return settles. */
  onStop?: (() => unknown) | undefined;
  /** A window with a bar, the same parts without a box around them, or a small button for a chat. Default `"framed"`. */
  variant?: "framed" | "plain" | "thumbnail" | undefined;
  /** The height of the bar and the buttons. A thumbnail is 12, 16 or 20rem wide. Default `"md"`. */
  size?: Size | undefined;
  /** Names the whole. Default `"The agent’s screen"`. */
  label?: string | undefined;
  /** The words. */
  labels?: Partial<AgentScreenLabels> | undefined;
  /** The language of times. Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Default: that of DateSettingsProvider, else the visitor's. */
  timeZone?: TimeZoneId | undefined;
  /** The parts in your own order. Default: the bar, the view, and the log if there are `actions`. */
  children?: ReactNode | undefined;
}

export type AgentScreenProps = AgentScreenOwnProps &
  Omit<PartProps<"div">, keyof AgentScreenOwnProps>;

interface ScreenContext {
  state: State;
  status: RunStatus;
  /** Whether the run goes on. */
  active: boolean;
  variant: "framed" | "plain" | "thumbnail";
  size: Size;
  width: number;
  height: number;
  src: string | undefined;
  alt: string;
  takenAt: InstantLike | null | undefined;
  pointer: AgentScreenPointer | null | undefined;
  address: string | undefined;
  title: string;
  actions: readonly AgentScreenAction[];
  /** The earlier action that is looked at. */
  past: AgentScreenAction | undefined;
  look: (id: string | null) => void;
  control: Control;
  /** What was asked for and hasn't come yet. */
  asked: Control | null;
  ask: ((control: Control) => void) | undefined;
  /** Gives the focus to what takes the keys, if control was asked for here. */
  enter: (field: HTMLElement | null) => void;
  remote: Remote;
  /** Whether presses and keys go out now. */
  open: boolean;
  request: ReactNode;
  onStop: (() => unknown) | undefined;
  labels: AgentScreenLabels;
  button: RefObject<HTMLElement>;
  root: RefObject<HTMLElement>;
  locale: Intl.LocalesArgument | undefined;
  timeZone: TimeZoneId | undefined;
}

const Context = createContext<ScreenContext | null>(null);

function useScreen(part: string): ScreenContext {
  const context = useContext(Context);
  if (!context) throw new Error(`Glowyx UI: ${part} must be placed inside AgentScreen.`);
  return context;
}

/** The app's own error, given to whoever watches for errors on the page. */
function report(error: unknown): void {
  if (typeof reportError === "function") reportError(error);
  else console.error(error);
}

type Send = (input: AgentScreenInput) => void;
type KeyInput = Extract<AgentScreenInput, { type: "keydown" | "keyup" }>;
type PointerInput = Extract<
  AgentScreenInput,
  { type: "pointerdown" | "pointermove" | "pointerup" }
>;

interface Remote {
  /** Passes it on. What comes up without having gone down over there is left out. */
  send: Send;
  /** Lets go of every key, and of the pointer's button. */
  release: () => void;
}

const unmodified: Modifiers = { altKey: false, ctrlKey: false, metaKey: false, shiftKey: false };

/** Sends what a person does, and knows what they hold down over there. */
function useRemote(onInput: Send | undefined): Remote {
  const keys = useRef(new Map<string, KeyInput>());
  const press = useRef<PointerInput | null>(null);
  // Who got the last one gets the release too, also when the app has taken `onInput` away with control.
  const sender = useRef<Send | undefined>(undefined);
  const pass = useStableCallback((input: AgentScreenInput) => {
    sender.current = onInput;
    onInput?.(input);
  });
  const send = useCallback(
    (input: AgentScreenInput) => {
      if ("key" in input) {
        const id = input.code || input.key;
        const down = keys.current.get(id);
        if (input.type === "keydown") keys.current.set(id, input);
        else if (!keys.current.delete(id)) return;
        // It comes up by the name it went down with: Shift may have gone before it.
        pass(input.type === "keyup" && down ? { ...input, key: down.key } : input);
      } else if ("pointerType" in input) {
        const { type } = input;
        if (type === "pointerup" && !press.current) return;
        const button = type === "pointerdown" ? input.button : (press.current?.button ?? -1);
        const next = { ...input, button };
        if (type === "pointerup") press.current = null;
        else if (type === "pointerdown" || press.current) press.current = next;
        pass(next);
      } else pass(input);
    },
    [pass],
  );
  const release = useCallback(() => {
    const held = [...keys.current.values()].reverse();
    const down = press.current;
    keys.current.clear();
    press.current = null;
    if (down) sender.current?.({ ...down, type: "pointerup" });
    for (const key of held) sender.current?.({ ...key, ...unmodified, type: "keyup" });
  }, []);
  return { send, release };
}

function modifiersOf(
  event: Modifiers & { getModifierState: (key: "AltGraph") => boolean },
): Modifiers {
  // Windows says Ctrl and Alt for AltGr, with which many write an @ or a bracket.
  const isWriting = event.getModifierState("AltGraph");
  return {
    altKey: event.altKey && !isWriting,
    ctrlKey: event.ctrlKey && !isWriting,
    metaKey: event.metaKey,
    shiftKey: event.shiftKey,
  };
}

const positive = (value: number, otherwise: number) => (value > 0 ? value : otherwise);

const thumbnailWidths: Record<Size, string> = {
  sm: "w-(--glowyx-agent-screen-thumb-width,--spacing(48))",
  md: "w-(--glowyx-agent-screen-thumb-width,--spacing(64))",
  lg: "w-(--glowyx-agent-screen-thumb-width,--spacing(80))",
};

const focusRing =
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** Yellow has 1.6:1 on white, so a line in it is a darker amber in light mode. */
const amber =
  "[--glowyx-agent-screen-amber:color-mix(in_oklab,--theme(--color-warning)_calc(65%_+_35%_*_var(--glow-dark,0)),--theme(--color-warning-foreground))]";

/**
 * The screen that an agent works on: its pictures, its pointer and what it did, and a way for a person to
 * take over. It draws what you give it and tells what people want. The connection is yours.
 */
export const AgentScreen = forwardRef<HTMLElement, AgentScreenProps>(function AgentScreen(
  {
    status: ownStatus = "running",
    src,
    alt = "",
    takenAt,
    width: ownWidth = 1280,
    height: ownHeight = 800,
    pointer,
    address,
    actions,
    value,
    defaultValue = null,
    onValueChange,
    control = "agent",
    onControlChange,
    onInput,
    request,
    onStop,
    variant = "framed",
    size = "md",
    label = "The agent’s screen",
    labels: ownLabels,
    locale,
    timeZone,
    children,
    ...props
  },
  forwardedRef,
) {
  const labels = { ...defaultLabels, ...ownLabels };
  const root = useRef<HTMLElement>(null);
  const button = useRef<HTMLElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const isThumbnail = variant === "thumbnail";

  const [chosen, look] = useControllableState<string | null>({
    value,
    defaultValue,
    onValueChange,
  });
  // One that the app has dropped from its list can't be looked at any more.
  const past = chosen === null ? undefined : actions?.find(({ id }) => id === chosen);

  const status = toRunStatus(ownStatus);
  const active = isActive(status);
  const holder: Control = active && status !== "pending" ? control : "agent";
  const state: State = past
    ? "past"
    : !active
      ? "ended"
      : status === "pending"
        ? "connecting"
        : holder === "person"
          ? "person"
          : status === "waiting"
            ? "waiting"
            : "agent";

  const [asked, setAsked] = useState<Control | null>(null);
  if (asked && (asked === control || !active)) setAsked(null);
  const follows = useRef(false);
  const remote = useRemote(onInput);
  const open = state === "person" && !asked && !isThumbnail && onInput !== undefined;
  const { release } = remote;
  // Whatever ends it, nothing stays pressed over there.
  useEffect(() => (open ? release : undefined), [open, release]);

  const ask = useStableCallback((next: Control) => {
    release();
    follows.current = next === "person";
    setAsked(next);
    // In the event itself, and a promise and an error come out the same way.
    const answer = async () => onControlChange?.(next);
    answer().catch((error) => {
      follows.current = false;
      setAsked(null);
      report(error);
    });
  });

  const enter = useStableCallback((field: HTMLElement | null) => {
    if (!field || !follows.current) return;
    follows.current = false;
    const { activeElement, body } = field.ownerDocument;
    // Somebody who has gone on to something else meanwhile stays there.
    if (activeElement === body || activeElement === button.current)
      field.focus({ preventScroll: true });
  });

  const { announce, region } = useAnnounce();
  const word: Record<RunStatus, string> = {
    pending: labels.connecting,
    running: labels.agentControls,
    waiting: typeof request === "string" ? request : labels.request,
    done: labels.done,
    error: labels.failed,
    stopped: labels.stopped,
  };
  const news = holder === "person" ? labels.personControls : word[status];
  const told = useRef(news);
  useEffect(() => {
    if (told.current === news) return;
    told.current = news;
    announce(news);
  }, [news, announce]);

  // The screen and the buttons go when the state changes, and the focus would go with them.
  useFocusHandover(
    root as RefObject<HTMLElement>,
    `${state} ${open}`,
    () => button.current ?? root.current,
  );

  const context: ScreenContext = {
    state,
    status,
    active,
    variant,
    size,
    width: positive(ownWidth, 1280),
    height: positive(ownHeight, 800),
    src: src || undefined,
    alt,
    takenAt,
    pointer,
    address,
    title: label,
    actions: actions ?? [],
    past,
    look,
    control: holder,
    asked,
    ask: onControlChange && ask,
    enter,
    remote,
    open,
    request,
    onStop,
    labels,
    button: button as RefObject<HTMLElement>,
    root: root as RefObject<HTMLElement>,
    locale,
    timeZone,
  };

  return usePart(
    // As a div's props, which are all we take: a button has them too.
    (isThumbnail ? "button" : "div") as "div",
    "agent-screen",
    cn(
      "relative min-w-0 text-foreground",
      amber,
      focusRing,
      isThumbnail
        ? [
            "block max-w-full cursor-(--glowyx-cursor-action,pointer) rounded-(--glowyx-agent-screen-radius,--theme(--radius-lg)) border-0 bg-transparent p-0 text-start",
            thumbnailWidths[size],
          ]
        : [
            "@container/agent-screen flex w-full flex-col rounded-(--glowyx-agent-screen-radius,--theme(--radius-xl))",
            // A container has no width of its own: without this one, it is 0 wide in a parent that shrinks to fit.
            "[contain-intrinsic-inline-size:min(20rem,65vw)]",
          ],
      variant === "framed" && "border border-border bg-card text-card-foreground shadow-sm",
      variant === "plain" && "gap-2",
      variant === "framed" &&
        holder === "person" &&
        "border-(--glowyx-agent-screen-amber) not-focus-visible:ring-1 not-focus-visible:ring-(--glowyx-agent-screen-amber) forced-colors:border-[Highlight]",
    ),
    {
      ...props,
      children: (
        <Context.Provider value={context}>
          {children ??
            (isThumbnail ? (
              <AgentScreenView />
            ) : (
              <>
                <AgentScreenBar />
                <AgentScreenView />
                {actions && <AgentScreenLog />}
              </>
            ))}
          {/* What a button holds is its name, and nobody would hear it. */}
          {!isThumbnail && region}
        </Context.Provider>
      ),
    },
    ref as unknown as ForwardedRef<HTMLElement>,
    {
      "data-state": state,
      "data-control": holder,
      "data-variant": variant,
      "data-size": size,
      ...(isThumbnail ? { type: "button" } : { role: "group", "aria-label": label, tabIndex: -1 }),
    },
  );
});

export type AgentScreenBarProps = Omit<
  ComponentProps<typeof BrowserFrame>,
  "ref" | "address" | "bar" | "tabs" | "title" | "label" | "interactive" | "children"
>;

const barButtons: Record<Size, string> = {
  sm: "h-6 px-2 text-xs",
  md: "h-7 px-3 text-xs",
  lg: "",
};

/** The bar of the window: the page's address, how the run stands, and Stop. `actions` puts buttons of yours beside it. */
export const AgentScreenBar = forwardRef<HTMLElement, AgentScreenBarProps>(function AgentScreenBar(
  { actions, className, ...props },
  ref,
) {
  const { status, active, control, variant, size, address, title, onStop, labels } =
    useScreen("AgentScreenBar");
  const [stopping, setStopping] = useState(false);
  const words: Record<RunStatus, [tone: StatusProps["tone"], word: string]> = {
    pending: ["default", labels.connecting],
    running: ["progress", labels.working],
    waiting: ["warning", labels.waiting],
    done: ["success", labels.done],
    error: ["error", labels.failed],
    stopped: ["default", labels.stopped],
  };
  const [tone, word] = control === "person" ? (["default", labels.paused] as const) : words[status];

  return (
    <BrowserFrame
      ref={ref}
      data-slot="agent-screen-bar"
      bar={address === undefined ? "title" : "address"}
      address={address}
      title={title}
      controls="none"
      size={size}
      finish={variant === "plain" ? "outline" : "surface"}
      {...props}
      className={cn(
        // Its own box is the window's, which isn't cut off: that would cut off the ring of the focus too.
        "overflow-visible rounded-none border-0 bg-transparent shadow-none",
        variant === "framed" &&
          "rounded-t-[inherit] [&>[data-slot=browser-frame-bar]]:rounded-t-[inherit]",
        className,
      )}
      actions={
        <span data-slot="agent-screen-bar-end" className="relative flex items-center gap-3">
          {address !== undefined && (
            <span data-slot="agent-screen-address" className="sr-only">
              {labels.address(address)}
            </span>
          )}
          <Status
            size={size === "lg" ? "md" : "sm"}
            tone={tone}
            pulse={status === "running" && control === "agent"}
            data-slot="agent-screen-status"
          >
            {word}
          </Status>
          {actions}
          {onStop && active && (
            <Button
              size="sm"
              variant="outline"
              loading={stopping}
              data-slot="agent-screen-stop"
              className={barButtons[size]}
              onClick={() => {
                const answer = onStop();
                if (!(answer instanceof Promise)) return;
                setStopping(true);
                answer.catch(report).then(() => setStopping(false));
              }}
            >
              <SquareIcon
                data-slot="agent-screen-icon"
                aria-hidden="true"
                className="size-3 fill-current"
              />
              {/* On a phone the address needs the room. */}
              <span data-slot="agent-screen-stop-word" className="@max-sm/agent-screen:sr-only">
                {labels.stop}
              </span>
            </Button>
          )}
        </span>
      }
    />
  );
});

/** Asks the browser for a picture and says when it can be drawn without a gap. */
async function decoded(src: string): Promise<void> {
  const image = new window.Image();
  image.src = src;
  if (typeof image.decode === "function") return image.decode();
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = reject;
  });
}

interface Shown {
  src: string;
  /** What it is of: the live screen, or the id of an action. */
  of: string | null;
  /** What it took the place of. It stays below, for a browser that draws the new one a moment later. */
  before?: string | undefined;
  /** When it came. */
  at?: number | undefined;
}

/**
 * The picture to draw: the newest one that is ready. They may come faster than they can be drawn, so one
 * that is overtaken still counts until a newer one is ready, or a fast stream would never show any.
 */
function useSteadyPicture(target: string | undefined, of: string | null) {
  const [shown, setShown] = useState<Shown | null>(target ? { src: target, of } : null);
  const [broken, setBroken] = useState<string | null>(null);
  if (!target && shown) setShown(null);

  const asked = useRef(0);
  const drawn = useRef(0);
  const subject = useRef(of);
  useEffect(() => {
    subject.current = of;
    if (!target) return;
    asked.current += 1;
    const turn = asked.current;
    const isLate = () => turn < drawn.current || subject.current !== of;
    decoded(target).then(
      () => {
        if (isLate()) return;
        drawn.current = turn;
        setBroken(null);
        setShown((last) => ({
          src: target,
          of,
          before: last && last.src !== target ? last.src : last?.before,
          at: Date.now(),
        }));
      },
      () => {
        if (!isLate()) setBroken(target);
      },
    );
  }, [target, of]);

  const failed = target !== undefined && broken === target;
  // The last live picture is better than none. In the place of an earlier one it would be a lie.
  const usable = target && !(failed && (shown?.src === target || shown?.of !== of)) ? shown : null;
  return { shown: usable, failed };
}

const pointerSizes: Record<Size, string> = { sm: "size-4", md: "size-5", lg: "size-6" };

const pressStyles = [
  "@keyframes glowyx-agent-screen-press{0%,60%{opacity:1}100%{opacity:0}}",
  "@keyframes glowyx-agent-screen-ripple{0%{opacity:1;transform:scale(.4)}100%{opacity:0;transform:scale(1.8)}}",
  "[data-slot=agent-screen-press][data-played]{animation:glowyx-agent-screen-press .8s linear backwards}",
  // After it has arrived: a ring that travels tells nobody where the press was.
  "@media (prefers-reduced-motion:no-preference){[data-slot=agent-screen-press][data-played]{animation:glowyx-agent-screen-ripple .6s ease-out .25s backwards}}",
].join("");

/** The agent's pointer. It glides, since a pointer that jumps tells nobody what happened. */
function AgentPointer({ x, y, pressed = false }: AgentScreenPointer) {
  const { width, height, size, variant } = useScreen("AgentScreenView");
  const [press, setPress] = useState({ down: pressed, count: 0 });
  if (press.down !== pressed) setPress({ down: pressed, count: press.count + (pressed ? 1 : 0) });

  return (
    <span
      aria-hidden="true"
      data-slot="agent-screen-pointer"
      data-pressed={pressed ? "" : undefined}
      // As large as the screen, so that a share of its own size is a share of the screen's.
      className="pointer-events-none absolute inset-0 block transition-transform duration-300 ease-out motion-reduce:transition-none"
      style={{ transform: `translate(${(x / width) * 100}%,${(y / height) * 100}%)` }}
    >
      <span
        // Another one for each press, so that it plays again.
        key={press.count}
        data-slot="agent-screen-press"
        data-played={press.count > 0 ? "" : undefined}
        className={cn(
          // Physical sides: left-0 -left-4. A place on the remote screen is counted from its left edge.
          "absolute -top-4 -left-4 block size-8 rounded-full border-2 bg-white/25 opacity-0",
          pressed && "opacity-100",
        )}
        style={{ borderColor: cobalt }}
      />
      <svg
        viewBox="0 0 20 20"
        aria-hidden="true"
        data-slot="agent-screen-arrow"
        className={cn(
          "absolute top-0 left-0 overflow-visible",
          pointerSizes[variant === "thumbnail" ? "sm" : size],
        )}
        style={{ filter: `drop-shadow(0 0 6px ${cobalt})` }}
      >
        <path
          d="M0 0 5.6 16.4 8.9 9.6 15.9 6.6Z"
          strokeWidth="1.5"
          strokeLinejoin="round"
          data-slot="agent-screen-arrow-shape"
          className="stroke-white forced-colors:fill-[Highlight]"
          style={{ fill: cobalt }}
        />
      </svg>
      {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
      <style {...{ href: "glowyx-agent-screen", precedence: "default" }}>{pressStyles}</style>
    </span>
  );
}

/** What another program on this computer or an input method is at work with. */
const unknownKeys = new Set(["Process", "Unidentified", "Dead"]);

/**
 * What takes presses and keys. It is a text field, though nothing is ever seen in it: only so does a phone
 * bring up its keyboard, and only so do input methods and the clipboard work.
 */
function RemoteScreen({ describedBy, typing }: { describedBy: string; typing: boolean }) {
  const { width, height, remote, labels, enter, button, root } = useScreen("AgentScreenView");
  const { send, release } = remote;
  const field = useRef<HTMLTextAreaElement>(null);

  useEffect(() => enter(field.current), [enter]);

  // Android's keyboards name no key for Backspace, and in an empty field nothing at all would tell of it.
  const filler = typing ? " " : "";
  useEffect(() => {
    if (field.current) field.current.value = filler;
  }, [filler]);

  const placeOf = useStableCallback((event: { clientX: number; clientY: number }) => {
    const box = (field.current as HTMLElement).getBoundingClientRect();
    const pixel = (distance: number, length: number, pixels: number) =>
      Math.min(pixels - 1, Math.max(0, Math.floor((distance / length) * pixels || 0)));
    return {
      x: pixel(event.clientX - box.left, box.width, width),
      y: pixel(event.clientY - box.top, box.height, height),
      scale: width / box.width || 1,
    };
  });

  const onWheel = useStableCallback((event: WheelEvent) => {
    event.preventDefault();
    const { x, y, scale } = placeOf(event);
    // Lines and pages, as some mice tell them.
    const unit = [scale, 16 * scale, height][event.deltaMode] ?? scale;
    send({
      type: "wheel",
      x,
      y,
      deltaX: Math.round(event.deltaX * unit),
      deltaY: Math.round(event.deltaY * unit),
      ...modifiersOf(event),
    });
  });
  // Not through React, whose listener can't keep the page from scrolling.
  useEffect(() => {
    const element = field.current;
    element?.addEventListener("wheel", onWheel, { passive: false });
    return () => element?.removeEventListener("wheel", onWheel);
  }, [onWheel]);

  const onPointer = (event: PointerEvent) => {
    if (!event.isPrimary) return;
    const { x, y } = placeOf(event);
    const { button, pointerType } = event;
    const type = event.type as PointerInput["type"];
    send({ type, x, y, button, pointerType, ...modifiersOf(event) });
  };
  const keyOf = (type: KeyInput["type"], event: KeyboardEvent): KeyInput => {
    const { key, code, repeat } = event;
    return { type, key, code, repeat, ...modifiersOf(event) };
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // The page's own shortcuts, and a dialog around it that Escape closes, are not meant.
    event.stopPropagation();
    // Some Linux desktops keep the one with Alt for themselves, and Windows the one with Shift.
    if (event.ctrlKey && (event.altKey || event.shiftKey) && event.key === "Escape") {
      event.preventDefault();
      release();
      (button.current ?? root.current)?.focus();
      return;
    }
    // Windows says Ctrl first, which would stay down over there while an @ is written.
    if (event.key === "AltGraph") return release();
    // These come as text. Safari marks the Enter that ends a word only by 229.
    if (event.nativeEvent.isComposing || event.keyCode === 229 || unknownKeys.has(event.key))
      return;
    const isPaste = (event.ctrlKey || event.metaKey) && !event.altKey && letterOf(event) === "v";
    if (isPaste) return;
    event.preventDefault();
    send(keyOf("keydown", event));
  };
  const onKeyUp = (event: KeyboardEvent) => {
    event.stopPropagation();
    // A Mac says nothing of the keys that come up while Command is down.
    if (event.key === "Meta") release();
    else send(keyOf("keyup", event));
  };
  const takeText = ({ currentTarget: element }: { currentTarget: HTMLTextAreaElement }) => {
    const { value } = element;
    // At once: it may be a password.
    element.value = filler;
    const text = value.startsWith(filler) ? value.slice(filler.length) : value;
    const key = text === "\n" ? "Enter" : value === filler || text ? null : "Backspace";
    if (key) {
      const press = { key, code: key, repeat: false, ...unmodified };
      send({ type: "keydown", ...press });
      send({ type: "keyup", ...press });
    } else if (text) send({ type: "text", text });
  };

  return (
    <textarea
      ref={field}
      aria-label={labels.screen}
      aria-describedby={describedBy}
      autoCapitalize="none"
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
      // A press on the screen shouldn't cover half of it with a phone's keyboard.
      inputMode={typing ? "text" : "none"}
      data-slot="agent-screen-input"
      // 16px, or an iPhone zooms in.
      className="peer absolute inset-0 z-1 block size-full cursor-default touch-none resize-none border-0 p-0 text-base opacity-0"
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onBlur={release}
      onInput={(event) => {
        if (!(event.nativeEvent as InputEvent).isComposing) takeText(event);
      }}
      onCompositionEnd={takeText}
      onPaste={(event) => {
        event.preventDefault();
        const text = event.clipboardData.getData("text/plain");
        // The Ctrl or Command of the shortcut isn't meant for the other side.
        release();
        if (text) send({ type: "text", text });
      }}
      onDrop={(event) => event.preventDefault()}
      onContextMenu={(event) => event.preventDefault()}
      onMouseDown={(event: MouseEvent<HTMLElement>) => {
        // The middle button would scroll this page.
        if (event.button !== 1) return;
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
      }}
      onPointerDown={(event) => {
        // A phone's keyboard may still hold the last word, which belongs to the field before.
        takeText(event);
        onPointer(event);
        // A drag goes on outside of the screen, up to its edge.
        if (event.isPrimary) event.currentTarget.setPointerCapture?.(event.pointerId);
      }}
      onPointerMove={onPointer}
      onPointerUp={onPointer}
      onPointerCancel={release}
    />
  );
}

/** How old the picture is, once that is worth saying. */
function PictureAge({ since }: { since: number }) {
  const { labels, locale: ownLocale } = useScreen("AgentScreenView");
  const { locale } = useDateSettings({ locale: ownLocale });
  const passed = useElapsed(since);
  if (passed === null || passed <= 5000) return null;
  const unit = passed < 60_000 ? "second" : passed < 3_600_000 ? "minute" : "hour";
  return (
    <span
      data-slot="agent-screen-age"
      className="pointer-events-none absolute start-2 bottom-2 z-2 block max-w-[calc(100%-1rem)] rounded-[calc(var(--radius)*4)] bg-background/85 px-2.5 py-1 font-medium text-foreground text-xs tabular-nums forced-colors:border"
    >
      {labels.age(formatDuration(passed / 1000, { units: [unit], locale }))}
    </span>
  );
}

function momentOf(value: InstantLike | null | undefined): number | null {
  if (value == null) return null;
  try {
    const moment = epochOf(value);
    // Throws outside the years 1 to 9999.
    toWallTime(moment, "UTC");
    return moment;
  } catch {
    // One wrong time must not take the whole screen with it.
    return null;
  }
}

const stripSizes: Record<Size, { row: string; button: string }> = {
  sm: { row: "min-h-11 gap-x-2 px-2.5 py-1.5 text-xs", button: "h-7 px-3 text-xs" },
  md: { row: "min-h-13 gap-x-3 px-3.5 py-2 text-sm", button: "" },
  lg: { row: "min-h-15 gap-x-4 px-4 py-2.5 text-base", button: "h-10 px-5 text-sm" },
};

interface StripProps {
  wayOutId: string;
  /** Whether a press on the screen brings up a phone's keyboard. */
  typing: boolean;
  onKeyboard: () => void;
}

/** Below the picture: who is in control, and the one button that changes it. It has the same height in every state. */
function Strip({ wayOutId, typing, onKeyboard }: StripProps) {
  const { state, active, variant, size, past, look, asked, ask, open, ...rest } =
    useScreen("AgentScreenView");
  const { request, labels, button } = rest;
  const isPerson = state === "person";

  const words: ReactNode = asked
    ? asked === "person"
      ? labels.takingOver
      : labels.handingBack
    : past
      ? labels.past(past.label)
      : {
          connecting: labels.nobodyControls,
          agent: labels.agentControls,
          waiting: request ?? labels.request,
          person: labels.personControls,
          past: null,
          ended: labels.nobodyControls,
        }[state];
  const action = past
    ? {
        name: active ? labels.backToLive : labels.backToEnd,
        icon: active ? (
          <RadioIcon aria-hidden="true" />
        ) : (
          <ChevronLastIcon
            aria-hidden="true"
            data-slot="agent-screen-icon"
            className="rtl:-scale-x-100"
          />
        ),
        run: () => look(null),
      }
    : isPerson
      ? {
          name: labels.handBack,
          icon: (
            <Undo2Icon
              data-slot="agent-screen-icon"
              aria-hidden="true"
              className="rtl:-scale-x-100"
            />
          ),
          run: () => ask?.("agent"),
        }
      : {
          name: labels.takeOver,
          icon: <HandIcon aria-hidden="true" />,
          run: () => ask?.("person"),
        };
  const hasAction = past !== undefined || (ask !== undefined && active && state !== "connecting");
  const sizes = stripSizes[size];

  return (
    <div
      data-slot="agent-screen-strip"
      className={cn(
        "flex flex-wrap items-center gap-y-1.5",
        sizes.row,
        variant === "plain" && "mt-2 rounded-lg px-0",
        isPerson && [
          "bg-[color-mix(in_oklab,--theme(--color-warning)_calc(18%_-_4%_*_var(--glow-dark,0)),--theme(--color-card))] text-card-foreground",
          variant === "plain" && "px-3",
        ],
      )}
    >
      <span
        data-slot="agent-screen-who"
        className="wrap-anywhere flex min-w-0 flex-1 basis-40 flex-wrap items-baseline gap-x-3 font-medium"
      >
        <span data-slot="agent-screen-words" className="min-w-0">
          {words}
        </span>
        {open && (
          <span
            id={wayOutId}
            data-slot="agent-screen-way-out"
            className="font-normal text-muted-foreground text-xs pointer-coarse:hidden"
          >
            {labels.wayOut}
          </span>
        )}
      </span>
      {open && (
        <Button
          size="sm"
          variant="outline"
          aria-pressed={typing}
          data-slot="agent-screen-keyboard"
          className={cn(
            "hidden aria-pressed:border-primary aria-pressed:bg-primary/10 pointer-coarse:inline-flex forced-colors:aria-pressed:border-[Highlight]",
            sizes.button,
          )}
          onClick={onKeyboard}
        >
          <KeyboardIcon aria-hidden="true" />
          {labels.keyboard}
        </Button>
      )}
      {hasAction && (
        <Button
          ref={button}
          size="sm"
          variant={state === "waiting" || isPerson ? "default" : "outline"}
          loading={asked !== null && !past}
          data-slot="agent-screen-control"
          className={sizes.button}
          onClick={action.run}
        >
          {action.icon}
          {action.name}
        </Button>
      )}
    </div>
  );
}

export type AgentScreenViewProps = PartProps<"div">;

/**
 * The picture with the agent's pointer, and below it who is in control. Children take the place of the
 * picture while it is live: a `video`, or the frame of your service. They fill it when they are as large
 * as it is, by `className="size-full"`.
 */
export const AgentScreenView = forwardRef<HTMLElement, AgentScreenViewProps>(
  function AgentScreenView({ children, ...props }, ref) {
    const screen = useScreen("AgentScreenView");
    const { state, active, variant, width, height, src, alt, pointer, past, control, open } =
      screen;
    const { labels } = screen;
    const isThumbnail = variant === "thumbnail";
    const isLive = past === undefined;
    const hasOwn = children != null && children !== false;
    const target = (past ? past.src : hasOwn ? undefined : src) || undefined;
    const { shown, failed } = useSteadyPicture(target, past?.id ?? null);
    const wayOutId = `${useId()}-way-out`;
    const [typing, setTyping] = useState(false);
    if (typing && !open) setTyping(false);
    const stage = useRef<HTMLSpanElement>(null);

    const isMissing = !shown && !(hasOwn && isLive);
    const isComing = isMissing && isLive && active && !failed;
    const since = screen.takenAt === null ? undefined : (momentOf(screen.takenAt) ?? shown?.at);
    const word = isComing ? labels.firstPicture : labels.noPicture;
    const stateWord = {
      pending: labels.connecting,
      running: control === "person" ? labels.personControls : labels.working,
      waiting: control === "person" ? labels.personControls : labels.waiting,
      done: labels.done,
      error: labels.failed,
      stopped: labels.stopped,
    }[screen.status];
    const pictureClasses = "absolute inset-0 block size-full object-fill";

    const content = (
      <>
        <span
          data-slot="agent-screen-room"
          className={cn(
            "block bg-muted",
            isThumbnail || variant === "plain" ? "rounded-lg" : "rounded-[inherit]",
          )}
        >
          <span
            ref={stage}
            data-slot="agent-screen-stage"
            aria-busy={isComing || undefined}
            className="relative isolate mx-auto block overflow-hidden rounded-[inherit]"
            style={{
              aspectRatio: `${width} / ${height}`,
              // The whole screen is in sight, also a phone's that stands upright.
              width: isThumbnail ? "100%" : `min(100%, ${(80 * width) / height}svh)`,
            }}
          >
            {hasOwn && (
              <span
                data-slot="agent-screen-live"
                // Kept, though it can't be seen: a stream that is taken away has to connect again.
                className={cn("absolute inset-0 block", !isLive && "invisible")}
              >
                {children}
              </span>
            )}
            {shown?.before && (
              <img
                key={shown.before}
                src={shown.before}
                alt=""
                data-slot="agent-screen-picture"
                className={pictureClasses}
              />
            )}
            {shown && (
              <img
                key={shown.src}
                src={shown.src}
                alt={shown.of === null ? alt : (past?.label ?? "")}
                data-slot="agent-screen-picture"
                className={cn(
                  pictureClasses,
                  "transition-opacity duration-150 motion-reduce:transition-none",
                  // Not yet the one that was asked for.
                  shown.of !== (past?.id ?? null) && "opacity-50 delay-150",
                )}
              />
            )}
            {isMissing && (
              <span
                data-slot="agent-screen-missing"
                className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-muted-foreground text-sm"
              >
                {isComing ? (
                  <LoaderCircleIcon
                    data-slot="agent-screen-icon"
                    aria-hidden="true"
                    className="size-5 animate-spin motion-reduce:animate-none"
                  />
                ) : (
                  <ImageIcon data-slot="agent-screen-icon" aria-hidden="true" className="size-5" />
                )}
                {!isThumbnail && (
                  <span data-slot="agent-screen-missing-word" className="max-w-full wrap-anywhere">
                    {word}
                  </span>
                )}
              </span>
            )}
            {pointer && isLive && active && control === "agent" && !isMissing && (
              <AgentPointer {...pointer} />
            )}
            {open && <RemoteScreen describedBy={wayOutId} typing={typing} />}
            <span
              aria-hidden="true"
              data-slot="agent-screen-line"
              className={cn(
                "pointer-events-none absolute inset-0 z-1 block rounded-[inherit] border-2 transition-colors duration-150 motion-reduce:transition-none",
                "peer-focus-visible:border-4 peer-focus-visible:border-ring",
                control === "person"
                  ? [
                      "border-(--glowyx-agent-screen-amber) forced-colors:border-[Highlight]",
                      // The edge of the window has it at the sides.
                      variant === "framed" && "border-x-0",
                    ]
                  : state === "agent" || state === "waiting"
                    ? "border-primary"
                    : "border-input",
              )}
            />
            {isLive && active && since !== undefined && state !== "waiting" && !isThumbnail && (
              <PictureAge since={since} />
            )}
            {isThumbnail && (
              <>
                {/* The picture's words name the button. Without them, what it is does. */}
                {!(shown && (past || alt)) && (
                  <span data-slot="agent-screen-name" className="sr-only">
                    {screen.title}
                  </span>
                )}
                {/* Between the two parts of the name. */}{" "}
                <span
                  data-slot="agent-screen-word"
                  className="absolute start-2 bottom-2 z-2 block max-w-[calc(100%-1rem)] truncate rounded-[calc(var(--radius)*4)] bg-background/85 px-2.5 py-1 font-medium text-foreground text-xs forced-colors:border"
                >
                  {stateWord}
                </span>
                <span
                  aria-hidden="true"
                  data-slot="agent-screen-larger"
                  className="absolute end-2 top-2 z-2 flex size-6 items-center justify-center rounded-full bg-background/85 text-foreground"
                >
                  <Maximize2Icon data-slot="agent-screen-icon" className="size-3.5" />
                </span>
              </>
            )}
          </span>
        </span>
        {!isThumbnail && (
          <Strip
            wayOutId={wayOutId}
            typing={typing}
            onKeyboard={() => {
              const field = stage.current?.querySelector("textarea");
              // An iPhone looks at this only when the field takes the focus, and only during the press.
              field?.blur();
              flushSync(() => setTyping(!typing));
              field?.focus({ preventScroll: true });
            }}
          />
        )}
      </>
    );

    return usePart(
      (isThumbnail ? "span" : "div") as "div",
      "agent-screen-view",
      cn(
        "block min-w-0",
        // The last part has only the words for a screen reader after it.
        !isThumbnail && "first:rounded-t-[inherit] nth-last-2:rounded-b-[inherit]",
        variant === "framed" && "overflow-hidden",
      ),
      { ...props, children: content },
      ref,
    );
  },
);

interface ActionRowProps extends AgentScreenAction, ReturnType<typeof useDateSettings> {
  isShown: boolean;
  look: (id: string | null) => void;
}

/** One action. Drawn again only when it changes: pictures come many times a second, and the log may be long. */
const ActionRow = memo(function ActionRow({
  id,
  label,
  src,
  isShown,
  look,
  ...rest
}: ActionRowProps) {
  const { time, locale, timeZone, hourCycle } = rest;
  const moment = momentOf(time);
  const wall = moment === null ? null : toWallTime(moment, timeZone, { seconds: true });
  const words = (
    <>
      {moment !== null && wall && (
        <time
          dateTime={new Date(moment).toISOString()}
          title={formatDate(wall, { locale, hourCycle, dateStyle: "full", timeStyle: "medium" })}
          data-slot="agent-screen-time"
          className="shrink-0 text-muted-foreground tabular-nums"
          suppressHydrationWarning
        >
          {formatTimeOfDay(wall, { locale, hourCycle, seconds: true })}
        </time>
      )}
      <span data-slot="agent-screen-action-label" className="wrap-anywhere min-w-0">
        {label}
      </span>
    </>
  );
  const row = "flex w-full items-baseline gap-x-3 rounded-md px-2 py-1.5 text-start";
  return (
    <li data-slot="agent-screen-action">
      {src ? (
        <button
          type="button"
          aria-pressed={isShown}
          data-slot="agent-screen-action-button"
          className={cn(
            row,
            "cursor-(--glowyx-cursor-action,pointer) border-0 bg-transparent text-inherit hover:bg-muted focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
            isShown &&
              "bg-muted font-medium inset-ring inset-ring-input forced-colors:outline-2 forced-colors:outline-[Highlight] forced-colors:outline-solid",
          )}
          onClick={() => look(isShown ? null : id)}
        >
          {words}
          <ImageIcon
            data-slot="agent-screen-icon"
            aria-hidden="true"
            className="ms-auto size-4 shrink-0 self-center text-muted-foreground"
          />
        </button>
      ) : (
        <span data-slot="agent-screen-action-text" className={row}>
          {words}
        </span>
      )}
    </li>
  );
});

/** The open list. A part of its own, so that nothing is done for it while it is closed. */
function ActionList({ label }: { label: string }) {
  const { actions, past, look, ...rest } = useScreen("AgentScreenLog");
  const settings = useDateSettings({ locale: rest.locale, timeZone: rest.timeZone });
  const { viewportRef, contentRef } = useStickToBottom({ enabled: past === undefined });
  return (
    <ScrollBox
      axis="y"
      label={label}
      ref={viewportRef}
      className="max-h-(--glowyx-agent-screen-list-height,--spacing(56)) px-1.5 pb-1.5"
    >
      <ol ref={contentRef} data-slot="agent-screen-actions" className="m-0 list-none p-0">
        {actions.map((action) => (
          <ActionRow
            key={action.id}
            id={action.id}
            label={action.label}
            time={action.time}
            src={action.src}
            isShown={action === past}
            look={look}
            {...settings}
          />
        ))}
      </ol>
    </ScrollBox>
  );
}

export type AgentScreenLogProps = Omit<CollapsibleProps, "children">;

/**
 * What the agent did, as a list that opens below the screen. The head says the last of it. An action with
 * a picture is a button that shows it. What people do while they are in control is never written here.
 */
export const AgentScreenLog = forwardRef<HTMLDivElement, AgentScreenLogProps>(
  function AgentScreenLog({ className, ...props }, ref) {
    const { actions, labels, variant, size } = useScreen("AgentScreenLog");
    const latest = actions[actions.length - 1];
    const text = size === "sm" ? "text-xs" : size === "lg" ? "text-base" : "text-sm";
    const head = labels.actions(actions.length);

    return (
      <Collapsible
        ref={ref}
        data-slot="agent-screen-log"
        className={mergeClassName(
          [
            "min-w-0",
            text,
            variant === "framed" ? "border-border border-t" : "rounded-lg border border-border",
          ],
          className,
        )}
        {...props}
      >
        <CollapsibleTrigger
          disabled={actions.length === 0}
          data-slot="agent-screen-log-trigger"
          className={cn(
            "group/agent-screen-log flex w-full min-w-0 cursor-(--glowyx-cursor-action,pointer) items-center gap-3 rounded-[inherit] px-3.5 py-2.5 text-start",
            "focus-visible:ring-inset disabled:cursor-default data-disabled:cursor-default data-disabled:opacity-100",
          )}
        >
          <span data-slot="agent-screen-log-count" className="shrink-0 font-medium tabular-nums">
            {head}
          </span>
          <span
            data-slot="agent-screen-log-latest"
            className="min-w-0 flex-1 truncate text-muted-foreground group-data-panel-open/agent-screen-log:invisible"
          >
            {latest?.label}
          </span>
          {latest && (
            <ChevronDownIcon
              data-slot="agent-screen-icon"
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-data-panel-open/agent-screen-log:rotate-180 motion-reduce:transition-none"
            />
          )}
        </CollapsibleTrigger>
        <CollapsibleContent className={text}>
          <ActionList label={head} />
        </CollapsibleContent>
      </Collapsible>
    );
  },
);
