"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useCallback,
  useState,
} from "react";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useDebouncedValue } from "../../hooks/use-debounced-value.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { isPlainDate, type PlainDate } from "../../lib/date-utils.js";
import { nextRelativeChange } from "../../lib/relative-format.js";
import { epochOf, type InstantLike, localTimeZone, toWallTime } from "../../lib/time-zone.js";
import { type Tone, toneRing } from "../../lib/tone-styles.js";
import { AvatarMark } from "./avatar-extras.js";
import { RelativeTime, type RelativeTimeProps } from "./relative-time.js";

/** `"unknown"` while nobody can say, such as before the connection stands. It draws nothing. */
export type PresenceStatus = "online" | "away" | "busy" | "offline" | "unknown";

type Known = Exclude<PresenceStatus, "unknown">;

const disc = "M0 6a6 6 0 1 0 12 0a6 6 0 1 0-12 0z";

/** Four colours are one to many people, so each state has a shape as well. What is cut out is empty. */
const looks: Record<Known, { shape: string; tone: Tone }> = {
  online: { shape: disc, tone: "success" },
  // A crescent.
  away: { shape: "M4.56.16A6 6 0 1 0 11.84 7.44A5.3 5.3 0 0 1 4.56.16z", tone: "warning" },
  busy: { shape: `${disc}M2.75 5h6.5v2h-6.5z`, tone: "error" },
  offline: { shape: `${disc}M2.6 6a3.4 3.4 0 1 0 6.8 0a3.4 3.4 0 1 0-6.8 0z`, tone: "default" },
};

const dotSizes = { sm: "size-2.5", md: "size-3", lg: "size-3.5" };
const textSizes = {
  sm: "gap-1.5 text-xs",
  md: "gap-1.5 text-[0.8125rem] leading-5",
  lg: "gap-2 text-sm",
};

const keyframes =
  "@keyframes glowyx-presence-wave{from{opacity:.5}to{opacity:0;transform:scale(2.4)}}";

export interface PresenceDotOwnProps {
  /** Default `"unknown"`, which draws nothing. */
  status?: PresenceStatus | undefined;
  /** 10, 12 or 14px. In an AvatarMark or an AvatarName it takes the size of their mark. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Sends out three soft waves, once, when it comes into the page. Default `false`. */
  pulse?: boolean | undefined;
}

export type PresenceDotProps = PresenceDotOwnProps & Omit<PartProps<"span">, "children">;

/**
 * The mark alone, hidden from screen readers: for a place where the word stands beside it, or as the
 * `mark` of an AvatarName.
 */
export const PresenceDot = forwardRef<HTMLSpanElement, PresenceDotProps>(function PresenceDot(
  { status = "unknown", size = "md", pulse = false, ...props },
  ref,
) {
  const look = status === "unknown" ? undefined : looks[status];
  const element = usePart(
    "span",
    "presence-dot",
    cn(
      look && toneRing[look.tone],
      "relative inline-flex shrink-0 rounded-full text-(--glowyx-tone) [print-color-adjust:exact] forced-colors:text-[CanvasText]",
      dotSizes[size],
    ),
    {
      ...props,
      children: look && (
        <>
          {pulse && (
            <>
              <span
                data-slot="presence-waves"
                className="absolute inset-0 animate-[glowyx-presence-wave_1.4s_ease-out_3] rounded-full bg-current opacity-0 motion-reduce:hidden"
              />
              {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
              <style {...{ href: "glowyx-presence", precedence: "default" }}>{keyframes}</style>
            </>
          )}
          <svg
            data-slot="presence-shape"
            viewBox="0 0 12 12"
            fill="currentColor"
            fillRule="evenodd"
            aria-hidden="true"
            className="relative size-full"
          >
            <path d={look.shape} />
          </svg>
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "aria-hidden": true, "data-status": status },
  );
  return look ? element : null;
});

/** The words it writes itself. */
export interface PresenceLabels {
  /** Default `"Online"`. */
  online: string;
  /** Default `"Away"`. */
  away: string;
  /** Default `"Busy"`. */
  busy: string;
  /** Default `"Offline"`. */
  offline: string;
  /** For somebody who is offline. Gets the time as it is written: 5 min. ago. Default: "Last seen 5 min. ago". */
  lastSeen: (time: ReactNode) => ReactNode;
  /** In place of it within the last minute. Default `"Last seen just now"`. */
  justNow: string;
}

const defaultLabels: PresenceLabels = {
  online: "Online",
  away: "Away",
  busy: "Busy",
  offline: "Offline",
  lastSeen: (time) => <>Last seen {time}</>,
  justNow: "Last seen just now",
};

export interface PresenceOwnProps extends Pick<RelativeTimeProps, "locale" | "timeZone" | "now"> {
  /** Default `"unknown"`, which draws nothing but what is inside. */
  status?: PresenceStatus | undefined;
  /** What to say in place of the status's own word, such as `"In a meeting"`. `""` when the page says it already. */
  label?: string | undefined;
  /** Shows the words. Default `false` round an avatar, where they are only read, and `true` alone. */
  showLabel?: boolean | undefined;
  /**
   * When somebody who is offline was there: a moment (an ISO text with its zone, milliseconds or a
   * Date) or a day. From a week on it is written as a date.
   */
  lastSeen?: InstantLike | PlainDate | null | undefined;
  /**
   * The size of the text, and of the dot beside it: 10, 12 or 14px. On an avatar the dot follows the
   * avatar's. Default `"md"`.
   */
  size?: "sm" | "md" | "lg" | undefined;
  /** Sends out three soft waves when somebody comes online while the page is open. Default `false`. */
  pulse?: boolean | undefined;
  /**
   * How long another status has to last before it is drawn, in milliseconds, so that a phone in a
   * tunnel doesn't flicker. 0 for the reader's own, which they have just chosen. Default `1000`.
   */
  delay?: number | undefined;
  /** The words, for your language. */
  labels?: Partial<PresenceLabels> | undefined;
  /** An Avatar, which gets the dot on its lower end corner. Without it the dot stands beside its word. */
  children?: ReactNode | undefined;
}

export type PresenceProps = PresenceOwnProps & Omit<PartProps<"span">, keyof PresenceOwnProps>;

const WEEK = 7;

/** The day, or the moment in milliseconds. `null` for nothing, and for what is neither. */
function read(value: PresenceOwnProps["lastSeen"]): PlainDate | number | null {
  if (value === null || value === undefined) return null;
  if (isPlainDate(value)) return value;
  try {
    return epochOf(value);
  } catch {
    return null;
  }
}

interface LastSeenProps extends Pick<RelativeTimeProps, "locale" | "timeZone" | "now"> {
  value: PlainDate | number;
  labels: PresenceLabels;
}

function LastSeen({ value, labels, ...given }: LastSeenProps) {
  const settings = useDateSettings(given);
  const { timeZone } = settings;
  const every = useCallback(
    (time: number) => nextRelativeChange(value, time, { timeZone, threshold: WEEK }),
    [value, timeZone],
  );
  const now = useNow({ every, now: settings.now });
  let seen = value;
  // Nobody was seen tomorrow. A moment ahead is a clock that is off, a day ahead another time zone.
  if (now !== null) {
    if (typeof value === "number") {
      if (value > now - 60_000) return labels.justNow;
    } else {
      const today = toWallTime(now, timeZone ?? localTimeZone()).slice(0, 10);
      if (value > today) seen = today;
    }
  }
  return labels.lastSeen(
    <RelativeTime value={seen} unitStyle="short" threshold={WEEK} {...given} />,
  );
}

/**
 * Whether somebody is there. Round an Avatar it puts a mark on the corner and the word after the
 * name, for those who listen. Alone it is the mark with its word, as in the head of a chat.
 */
export const Presence = forwardRef<HTMLSpanElement, PresenceProps>(function Presence(
  {
    status = "unknown",
    label,
    lastSeen,
    size = "md",
    pulse = false,
    delay = 1000,
    labels: ownLabels,
    locale,
    timeZone,
    now,
    children,
    showLabel = children == null || children === false,
    ...props
  },
  ref,
) {
  const settled = useDebouncedValue(status, delay);
  // The first answer is no flicker.
  const drawn = settled === "unknown" ? status : settled;

  // Nobody comes online by being there already when the page opens.
  const [last, setLast] = useState({ drawn, came: false });
  if (last.drawn !== drawn) {
    setLast({ drawn, came: drawn === "online" && last.drawn !== "unknown" });
  }

  const labels = { ...defaultLabels, ...ownLabels };
  const seen = read(lastSeen);
  let words: ReactNode = label;
  if (label === undefined && drawn !== "unknown") {
    words =
      drawn === "offline" && seen !== null ? (
        <LastSeen key={seen} value={seen} {...{ labels, locale, timeZone, now }} />
      ) : (
        labels[drawn]
      );
  }
  const said = drawn !== "unknown" && words !== "";
  const wraps = children != null && children !== false;
  const text = said && (
    <span data-slot="presence-label" className={showLabel ? "min-w-0 wrap-anywhere" : "sr-only"}>
      {/* What stands before it is the name, and a list of names goes on after it. */}
      {wraps && !showLabel ? <>, {words}</> : words}
    </span>
  );
  const known = drawn !== "unknown";
  const dot = known && <PresenceDot status={drawn} size={size} pulse={pulse && last.came} />;

  const alone = usePart(
    "span",
    "presence",
    cn(
      "relative inline-flex min-w-0 max-w-full text-muted-foreground",
      wraps ? "items-center" : "items-start",
      textSizes[size],
      wraps && "gap-2.5",
    ),
    {
      ...props,
      children: wraps ? (
        <>
          <AvatarMark mark={dot || null} label="" style={markSize}>
            {children}
          </AvatarMark>
          {text}
        </>
      ) : (
        <>
          {/* As high as a line, or it would stand between two when the words wrap. */}
          <span data-slot="presence-line" className="flex h-[1lh] items-center">
            {dot}
          </span>
          {text}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-status": drawn, "data-size": size },
  );
  if (!wraps) return known ? alone : null;
  if (showLabel) return alone;
  return (
    <AvatarMark
      ref={ref}
      data-slot="presence"
      // No data-size: an AvatarGroup would take it for the avatar's.
      data-status={drawn}
      {...props}
      mark={dot || null}
      label=""
      style={{ ...markSize, ...props.style }}
      className={cn(
        // In a group the next avatar lies under the mark, and would show through its shape.
        "in-data-[slot=avatar-group]:**:data-[slot=presence-dot]:bg-background",
        props.className,
      )}
    >
      {children}
      {text}
    </AvatarMark>
  );
});

/** 10, 12 and 14px on an avatar of 32, 40 and 48px. Under 10px the shapes would blur. */
const markSize = {
  "--glowyx-avatar-mark-size":
    "clamp(0.625rem,calc(var(--glowyx-avatar-mark-across)*0.25 + 0.125rem),1.5rem)",
} as CSSProperties;
