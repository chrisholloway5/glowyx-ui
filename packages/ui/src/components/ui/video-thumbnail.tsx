"use client";

import { cn } from "cn";
import { CalendarClockIcon, CheckIcon, LockIcon, PlayIcon, RadioIcon } from "lucide-react";
import {
  type CSSProperties,
  type FocusEvent,
  forwardRef,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMotionScope } from "../../hooks/use-motion-scope.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { formatClock, spokenTime } from "../../lib/media-time.js";
import { type MediaCue, type MediaThumbnail, thumbnailAt } from "../../lib/webvtt.js";
import { Image } from "./image.js";
import { ImagePlaceholder } from "./image-placeholder.js";

/** A short clip without sound, or stills of the video that follow each other. */
export type VideoThumbnailPreview =
  | { /** The address of the clip. Six seconds of it are shown at most. */ src: string }
  | {
      /** What `parseVtt` reads from the file of preview pictures that players use. */
      thumbnails: readonly MediaCue[];
      /** How many of them, taken evenly from the whole video. Default `6`. */
      count?: number | undefined;
      /** The address of the WebVTT file, from which relative ones in it are taken. */
      baseUrl?: string | undefined;
    };

/** Every word it writes. */
export interface VideoThumbnailLabels {
  live: string;
  upcoming: string;
  new: string;
  locked: string;
  /** From 95% on. */
  watched: string;
  /** For screen readers, with a whole number from 1 to 94. */
  partWatched: (percent: number) => string;
}

const defaultLabels: VideoThumbnailLabels = {
  live: "Live",
  upcoming: "Upcoming",
  new: "New",
  locked: "Locked",
  watched: "Watched",
  partWatched: (percent) => `${percent}% watched`,
};

export interface VideoThumbnailOwnProps {
  /** The still. Without one, or when it fails, a plain surface stands there, with a play sign if it can be played. */
  src?: string | null | undefined;
  /** What the still shows, when that matters beside the title. Default `""`. */
  alt?: string | undefined;
  /** The title of the video, which names the link. It isn't shown: that is for the card around it. */
  title: string;
  /** Where the video is. Without it the thumbnail is a button. */
  href?: string | undefined;
  /** Its length in seconds. One that isn't known shows nothing. */
  duration?: number | undefined;
  /** How much was watched, from 0 to 1. From 0.95 on it counts as watched, and says so. */
  progress?: number | undefined;
  /** Live and upcoming stand in place of the length, new and locked in the other corner. Default `"none"`. */
  status?: "none" | "live" | "upcoming" | "new" | "locked" | undefined;
  /** Other words for the status, such as `"Today, 18:00"` for an upcoming one. */
  statusLabel?: string | undefined;
  /**
   * What runs once while the pointer or the focus rests on it. It is fetched then, and not before.
   * With reduced motion and on touch there is none.
   */
  preview?: VideoThumbnailPreview | undefined;
  /** When the play sign shows: under the pointer and with the focus, always, or never. Default `"hover"`. */
  playMark?: "hover" | "always" | "none" | undefined;
  /** The size of the play sign and of the words on the picture. The width is that of its place. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Width divided by height. Default `16 / 9`. */
  ratio?: number | undefined;
  /** Buttons for the upper corner, such as "Watch later". They stand beside the link, not in it. */
  actions?: ReactNode | undefined;
  /** Replaces the words it writes. */
  labels?: Partial<VideoThumbnailLabels> | undefined;
  /** For the length in words. Default the visitor's own language. */
  locale?: Intl.LocalesArgument | undefined;
  /** Classes for the box, such as its width. */
  className?: string | undefined;
  /** Styles for the box. */
  style?: CSSProperties | undefined;
}

/** What isn't named above goes to the link, `render` and the ref too. */
export type VideoThumbnailProps = VideoThumbnailOwnProps &
  Omit<PartProps<"a">, "children" | keyof VideoThumbnailOwnProps>;

/** How long the pointer has to rest, in ms: who crosses a page of forty videos asks for none. */
const REST = 300;
/** How long a preview runs at most, and how long one of its stills stays, in ms. */
const LONGEST = 6000;
const LONGEST_STILL = 1000;

/** Stops the preview that runs, of which there is one on a page. */
let stopRunning: (() => void) | undefined;

const savesData = () =>
  (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;

/** Whether a preview runs, and what starts and ends one. */
function usePreview(possible: boolean) {
  const [running, setRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mine = useRef<(() => void) | undefined>(undefined);

  // Asked to stand still while it runs. It doesn't go on by itself when it may run again.
  if (running && !possible) setRunning(false);

  const letGo = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = undefined;
    if (mine.current && stopRunning === mine.current) stopRunning = undefined;
    mine.current = undefined;
  }, []);
  const stop = useCallback(() => {
    letGo();
    setRunning(false);
  }, [letGo]);

  const start = () => {
    if (!possible || timer.current !== undefined || mine.current || savesData()) return;
    timer.current = setTimeout(() => {
      timer.current = undefined;
      stopRunning?.();
      mine.current = stop;
      stopRunning = stop;
      setRunning(true);
    }, REST);
  };

  useEffect(() => stop, [stop]);
  useEffect(() => {
    if (!possible) letGo();
  }, [possible, letGo]);

  return { running: running && possible, start, stop };
}

/** The clip over the still. If it is refused or fails, the still is what people see. */
function Clip({ src, onEnd }: { src: string; onEnd: () => void }) {
  const [shows, setShows] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const end = useRef(onEnd);

  useEffect(() => {
    end.current = onEnd;
  });
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    // Here and not as a prop: the clean-up takes it away, and in StrictMode the effect runs again.
    element.src = src;
    // React writes no attribute for it, and with sound no browser would start by itself.
    element.muted = true;
    element.play().catch((error: unknown) => {
      // Refused, such as to save power. Only the clean-up below aborts it, and then it isn't over.
      if ((error as Error | undefined)?.name !== "AbortError") end.current();
    });
    return () => {
      clearTimeout(timer.current);
      // A film that is only taken out of the page goes on loading.
      element.pause();
      element.removeAttribute("src");
      element.load();
    };
  }, [src]);

  return (
    <video
      ref={video}
      data-slot="video-thumbnail-clip"
      muted
      playsInline
      disablePictureInPicture
      disableRemotePlayback
      tabIndex={-1}
      preload="auto"
      onPlaying={() => {
        setShows(true);
        timer.current ??= setTimeout(onEnd, LONGEST);
      }}
      onEnded={onEnd}
      onError={onEnd}
      className={cn(
        "absolute inset-0 size-full object-cover transition-opacity duration-200",
        !shows && "opacity-0",
      )}
    />
  );
}

/** So many stills, from the middle of as many equal parts of the video. */
function pick(preview: Extract<VideoThumbnailPreview, { thumbnails: unknown }>): MediaThumbnail[] {
  const { thumbnails: cues, count = 6, baseUrl } = preview;
  const wanted = Math.min(cues.length, Math.max(1, Math.floor(count) || 1));
  return Array.from({ length: wanted }, (_, index) => {
    const cue = cues[Math.floor(((index + 0.5) * cues.length) / wanted)];
    return cue && thumbnailAt(cues, cue.start, baseUrl);
  }).filter((picture) => picture !== undefined);
}

/** Stills over the still, one after the other. A still may be a part of one large picture. */
function Stills({ pictures, onEnd }: { pictures: readonly MediaThumbnail[]; onEnd: () => void }) {
  const [at, setAt] = useState(0);
  const [room, setRoom] = useState<{ width: number; height: number }>();
  const box = useRef<HTMLSpanElement>(null);
  const each = Math.min(LONGEST_STILL, LONGEST / pictures.length);
  const end = useRef(onEnd);

  useEffect(() => {
    end.current = onEnd;
  });
  useEffect(() => {
    const element = box.current;
    // Once is enough: nobody changes the size of the window with the pointer resting here.
    if (element) setRoom({ width: element.clientWidth, height: element.clientHeight });
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (at + 1 < pictures.length) setAt(at + 1);
      else end.current();
    }, each);
    return () => clearTimeout(timer);
  }, [at, each, pictures.length]);

  const picture = pictures[at];
  let part: CSSProperties = { inset: 0, backgroundSize: "cover", backgroundPosition: "center" };
  if (picture?.width && picture.height) {
    const { width, height, x, y } = picture;
    part = {
      width,
      height,
      backgroundPosition: `${-x}px ${-y}px`,
      // From its middle, and as large as it takes to fill the box.
      left: "50%",
      top: "50%",
      transform: `translate(-50%, -50%) scale(${room ? Math.max(room.width / width, room.height / height) : 1})`,
    };
  }
  return (
    <span
      ref={box}
      data-slot="video-thumbnail-stills"
      className="absolute inset-0 block overflow-hidden"
    >
      {picture && room && (
        <span
          data-slot="video-thumbnail-still"
          className="absolute block bg-no-repeat"
          style={{ ...part, backgroundImage: `url(${JSON.stringify(picture.src)})` }}
        />
      )}
    </span>
  );
}

const sizes = {
  sm: {
    pill: "gap-1 rounded-sm px-1 text-[0.6875rem] leading-4 [&_svg]:size-2.5",
    corner: "p-1",
    mark: "size-8 [&_svg]:size-3.5",
  },
  md: {
    pill: "gap-1 rounded-md px-1.5 py-0.5 text-xs leading-4 [&_svg]:size-3",
    corner: "p-2",
    mark: "size-10 [&_svg]:size-4",
  },
  lg: {
    pill: "gap-1.5 rounded-md px-2 py-0.5 text-sm leading-5 [&_svg]:size-3.5",
    corner: "p-3",
    mark: "size-14 [&_svg]:size-6",
  },
} as const;

const statusIcons = {
  live: RadioIcon,
  upcoming: CalendarClockIcon,
  new: undefined,
  locked: LockIcon,
} as const;

/** White on this has over 10:1 on a white still. */
const darkPill = "bg-black/75 text-white";
const statusColors = {
  live: "bg-destructive text-destructive-foreground",
  upcoming: darkPill,
  new: "bg-primary text-primary-foreground",
  locked: darkPill,
} as const;

/**
 * The still of a video as one link: with its length, how much was watched and a short preview without
 * sound. Its title and its channel are for the card or the row around it.
 */
export const VideoThumbnail = forwardRef<HTMLElement, VideoThumbnailProps>(function VideoThumbnail(
  {
    src,
    alt = "",
    title,
    href,
    duration,
    progress = 0,
    status = "none",
    statusLabel,
    preview,
    playMark = "hover",
    size = "md",
    ratio = 16 / 9,
    actions,
    labels,
    locale,
    className,
    style,
    render,
    onFocus,
    onBlur,
    ...props
  },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const spoken = useFormatLocale(locale);
  const reduced = useReducedMotion();
  const paused = useMotionScope()?.paused === true;
  const pictures = preview && "thumbnails" in preview ? preview.thumbnails.length : 1;
  const playable = status !== "upcoming" && status !== "locked";
  const { running, start, stop } = usePreview(
    preview !== undefined && pictures > 0 && playable && !reduced && !paused,
  );

  const word = status === "none" ? undefined : statusLabel || words[status];
  const hasClock = status === "live" || status === "upcoming";
  const hasLength =
    !hasClock && duration !== undefined && Number.isFinite(duration) && duration > 0;
  // NaN, which 0 of 0 seconds gives, is nothing watched.
  const share = hasClock ? 0 : Math.min(1, Math.max(0, progress || 0));
  const isWatched = share >= 0.95;
  const name = [
    title,
    hasLength && spokenTime(duration, spoken),
    word,
    isWatched
      ? words.watched
      : share > 0 && words.partWatched(Math.min(94, Math.max(1, Math.round(share * 100)))),
  ]
    .filter(Boolean)
    .join(", ");

  const { pill, corner, mark } = sizes[size];
  const pillClasses = cn(
    "inline-flex min-w-0 items-center font-medium tabular-nums [print-color-adjust:exact] forced-colors:border [&_svg]:shrink-0",
    pill,
  );
  const StatusIcon = status === "none" ? undefined : statusIcons[status];
  const statusPill = status !== "none" && (
    <span data-slot="video-thumbnail-status" className={cn(pillClasses, statusColors[status])}>
      {StatusIcon && <StatusIcon />}
      <span data-slot="video-thumbnail-word" className="truncate">
        {word}
      </span>
    </span>
  );

  const link = usePart(
    href === undefined ? "button" : "a",
    "video-thumbnail-link",
    "absolute inset-0 z-1 block cursor-(--glowyx-cursor-action,pointer) rounded-[inherit] focus-visible:outline-hidden",
    {
      ...props,
      href,
      render,
      onFocus: (event: FocusEvent<HTMLAnchorElement>) => {
        onFocus?.(event);
        // Not after a press, which moves the focus as well.
        if (event.currentTarget.matches(":focus-visible")) start();
      },
      onBlur: (event: FocusEvent<HTMLAnchorElement>) => {
        onBlur?.(event);
        stop();
      },
      children: (
        <span data-slot="video-thumbnail-name" className="sr-only" suppressHydrationWarning>
          {name}
        </span>
      ),
    } as PartProps<"a">,
    ref,
    { type: href === undefined && !render ? "button" : undefined },
  );

  return (
    <div
      data-slot="video-thumbnail"
      data-size={size}
      data-status={status}
      data-watched={isWatched ? "" : undefined}
      data-previewing={running ? "" : undefined}
      className={cn(
        "group/thumbnail @container/thumbnail relative isolate block w-full min-w-0 rounded-(--glowyx-video-thumbnail-radius,--theme(--radius-xl))",
        // The link by its place and not by its data-slot: the trigger of a dialog puts its own there.
        "has-[>:focus-visible]:ring-(length:--glowyx-ring-width,3px) has-[>:focus-visible]:ring-ring has-[>:focus-visible]:ring-offset-[length:var(--glowyx-ring-offset,2px)] has-[>:focus-visible]:ring-offset-background",
        className,
      )}
      style={style}
      onPointerEnter={(event: PointerEvent) => {
        // A finger that comes down is about to follow the link.
        if (event.pointerType !== "touch") start();
      }}
      onPointerLeave={stop}
    >
      <Image
        src={src}
        alt={alt}
        ratio={ratio}
        className="rounded-[inherit]"
        fallback={
          <ImagePlaceholder
            render={<span />}
            kind="video"
            className={cn(
              "rounded-none @max-[120px]/thumbnail:[&>svg]:hidden",
              // One play sign is enough, and none for what can't be played.
              !playable || playMark === "always"
                ? "[&>svg]:hidden"
                : playMark === "hover" &&
                    "group-hover/thumbnail:[&>svg]:invisible group-has-[>:focus-visible]/thumbnail:[&>svg]:invisible",
            )}
          />
        }
      />
      {/* Clipped by itself: the actions may show a ring, or open something, over the edge. */}
      <span
        aria-hidden="true"
        data-slot="video-thumbnail-marks"
        className="pointer-events-none absolute inset-0 block overflow-hidden rounded-[inherit]"
      >
        {running && preview && <Preview preview={preview} onEnd={stop} key="preview" />}
        {playable && playMark !== "none" && (
          <span
            data-slot="video-thumbnail-mark"
            className={cn(
              "absolute inset-0 m-auto flex items-center justify-center rounded-full bg-black/70 text-white transition-opacity duration-150 @max-[120px]/thumbnail:hidden motion-reduce:transition-none print:hidden forced-colors:border",
              mark,
              playMark === "hover" &&
                "opacity-0 group-hover/thumbnail:opacity-100 group-has-[>:focus-visible]/thumbnail:opacity-100",
              // It would lie in the middle of what is shown.
              "group-data-previewing/thumbnail:opacity-0!",
            )}
          >
            <PlayIcon data-slot="video-thumbnail-icon" className="translate-x-px fill-current" />
          </span>
        )}
        <span
          data-slot="video-thumbnail-top"
          className={cn(
            "absolute inset-x-0 top-0 flex flex-wrap gap-1 @max-[120px]/thumbnail:hidden",
            corner,
            actions && "max-w-[calc(100%-3.5rem)]",
          )}
        >
          {!hasClock && statusPill}
          {isWatched && (
            <span data-slot="video-thumbnail-watched" className={cn(pillClasses, darkPill)}>
              <CheckIcon />
              <span data-slot="video-thumbnail-word" className="truncate">
                {words.watched}
              </span>
            </span>
          )}
        </span>
        <span
          data-slot="video-thumbnail-bottom"
          className={cn(
            "absolute inset-x-0 bottom-0 flex justify-end",
            corner,
            share > 0 && "mb-[3px]",
          )}
        >
          {hasClock && statusPill}
          {hasLength && (
            <span data-slot="video-thumbnail-duration" className={cn(pillClasses, darkPill)}>
              {formatClock(duration)}
            </span>
          )}
        </span>
        {share > 0 && (
          <span
            data-slot="video-thumbnail-progress"
            className="absolute inset-x-0 bottom-0 block h-[3px] bg-black/60 [print-color-adjust:exact] forced-colors:bg-[Canvas]"
          >
            <span
              data-slot="video-thumbnail-progress-part"
              className="block h-full bg-(--glowyx-video-thumbnail-fill,--theme(--color-primary)) forced-colors:bg-[Highlight]"
              style={{ width: `${isWatched ? 100 : share * 100}%` }}
            />
          </span>
        )}
      </span>
      {link}
      {actions != null && actions !== false && (
        <div
          data-slot="video-thumbnail-actions"
          className={cn(
            "absolute end-0 top-0 z-2 flex gap-1 @max-[120px]/thumbnail:hidden",
            corner,
          )}
        >
          {actions}
        </div>
      )}
    </div>
  );
});

function Preview({ preview, onEnd }: { preview: VideoThumbnailPreview; onEnd: () => void }) {
  // What it began with: an app may write the object anew with each render.
  const [first] = useState(preview);
  const [pictures] = useState(() => ("thumbnails" in first ? pick(first) : []));
  return "thumbnails" in first ? (
    <Stills pictures={pictures} onEnd={onEnd} />
  ) : (
    <Clip src={first.src} onEnd={onEnd} />
  );
}
