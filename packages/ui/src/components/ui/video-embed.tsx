"use client";

import { cn } from "cn";
import { AppWindowIcon, LoaderCircleIcon, MapIcon, PlayIcon } from "lucide-react";
import {
  forwardRef,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { hostInText } from "../../lib/host-in-text.js";
import { formatClock, spokenTime } from "../../lib/media-time.js";
import { safeUrl, sourceHost } from "../../lib/safe-url.js";
import { Image } from "./image.js";
import { ImagePlaceholder } from "./image-placeholder.js";

/** Every word it writes. */
export interface VideoEmbedLabels {
  /** The name of the button over the whole box. The duration is in words already. */
  button: (title: string, kind: "video" | "map" | "other", duration?: string) => string;
  /** The word on the button for a map and for other things; a video has a play sign. */
  mark: (kind: "map" | "other") => string;
  /** What a press will do, for the site's host, such as "videos.example.com". */
  notice: (host: string, kind: "video" | "map" | "other") => string;
}

const marks = { map: "Show map", other: "Show content" } as const;

const defaultLabels: VideoEmbedLabels = {
  button: (title, kind, duration) =>
    `${kind === "video" ? "Play video" : marks[kind]}: ${title}${duration ? `, ${duration}` : ""}`,
  mark: (kind) => marks[kind],
  notice: (host, kind) =>
    `${kind === "video" ? "Playing" : "Showing this"} loads content from ${host}`,
};

export interface VideoEmbedOwnProps {
  /**
   * The address that the other site gives for embedding. Only `http` and `https`, or a page of your
   * own site: anything else is refused, with a warning in development.
   */
  src: string;
  /** What it is, such as the name of the video. It names the button and the frame. */
  title: string;
  /** Your own picture of it. Without one a plain surface shows: none is fetched from the other site. */
  poster?: string | undefined;
  /** Width divided by height. Default `16 / 9`. */
  ratio?: number | undefined;
  /** What it is, which changes the drawing and the words. Default `"video"`. */
  kind?: "video" | "map" | "other" | undefined;
  /**
   * The line that says what a press does; `false` for none. Default a sentence with the host of `src`,
   * and none for a page of your own site.
   */
  notice?: ReactNode | false | undefined;
  /**
   * Whether the visitor has already agreed to content from there, from your cookie choice. `true` takes
   * the notice away, and the press stays. Going back to `false` takes the frame out again.
   */
  allowed?: boolean | undefined;
  /** Called on a press while `allowed` isn't `true`: the press is the agreement. */
  onAllow?: (() => void) | undefined;
  /**
   * What is added to the address on a press, so that one press is enough; `""` for nothing. Default
   * `"autoplay=1"` for a video.
   */
  autoPlayParam?: string | undefined;
  /** The page of the video itself: where a ctrl-click leads, and a press without JavaScript. Default `src`. */
  href?: string | undefined;
  /** Its length in seconds. */
  duration?: number | undefined;
  /**
   * What the frame may do. Default `"autoplay; encrypted-media; picture-in-picture; fullscreen"` for a
   * video, else `"fullscreen"`.
   */
  allow?: string | undefined;
  /** Replaces the words it writes. */
  labels?: Partial<VideoEmbedLabels> | undefined;
  /** For the length in words. Default the visitor's own language. */
  locale?: Intl.LocalesArgument | undefined;
}

export type VideoEmbedProps = VideoEmbedOwnProps &
  Omit<PartProps<"div">, "children" | "title" | keyof VideoEmbedOwnProps>;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warnAboutAddress(src: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  console.warn(
    `Glowyx UI: VideoEmbed doesn't load "${src.slice(0, 80)}". Give it an address with http or https.`,
  );
}

/** The address with `param` in its query, in place of one of that name. The rest stays as it is written. */
function withParam(address: string, param: string): string {
  if (!param) return address;
  const [, path = "", query = "", hash = ""] =
    /^([^?#]*)(?:\?([^#]*))?(#[\s\S]*)?$/.exec(address) ?? [];
  const nameOf = (pair: string) => pair.split("=")[0];
  const added = param.split("&");
  const names = new Set(added.map(nameOf));
  const kept = query.split("&").filter((pair) => pair && !names.has(nameOf(pair)));
  return `${path}?${[...kept, ...added].join("&")}${hash}`;
}

const markIcons = { video: PlayIcon, map: MapIcon, other: AppWindowIcon };

/**
 * Another site's video, map or form, which stays out of the page until somebody presses. Before that
 * nothing is asked of the other site, not even a picture.
 */
export const VideoEmbed = forwardRef<HTMLElement, VideoEmbedProps>(function VideoEmbed(
  {
    src,
    title,
    poster,
    ratio = 16 / 9,
    kind = "video",
    notice,
    allowed,
    onAllow,
    autoPlayParam = kind === "video" ? "autoplay=1" : "",
    href,
    duration,
    allow = kind === "video"
      ? "autoplay; encrypted-media; picture-in-picture; fullscreen"
      : "fullscreen",
    labels,
    locale,
    ...props
  },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const spoken = useFormatLocale(locale);
  const hydrated = useHydrated();
  const noticeId = useId();
  const address = safeUrl(src, { schemes: ["http", "https"] })?.href;

  const [opened, setOpened] = useState<{ src: string; loaded: boolean } | null>(null);
  const [wasAllowed, setWasAllowed] = useState(allowed);
  // While rendering, not in an effect: nothing of a new address may load by itself, not for one frame,
  // and neither when the old one comes back.
  if (opened && opened.src !== src) setOpened(null);
  if (wasAllowed !== allowed) {
    setWasAllowed(allowed);
    if (wasAllowed && opened) setOpened(null);
  }
  const isOpen = opened !== null && opened.src === src && address !== undefined;
  const isLoaded = isOpen && opened.loaded;

  const frame = useRef<HTMLIFrameElement>(null);
  // The button is gone, and with it the focus: it goes on in the frame. In the same commit, so that no
  // screen reader hears of the top of the page in between.
  useIsomorphicLayoutEffect(() => {
    if (isOpen) frame.current?.focus({ preventScroll: true });
  }, [isOpen]);

  const refused = address === undefined;
  useEffect(() => {
    if (refused) warnAboutAddress(src);
  }, [refused, src]);

  const open = (event: MouseEvent<HTMLAnchorElement>) => {
    // Those open the link somewhere else, as on any link.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (allowed !== true) onAllow?.();
    setOpened({ src, loaded: false });
  };

  const host = sourceHost(src);
  const line = notice === undefined ? host && hostInText(words.notice(host, kind), [host]) : notice;
  const hasNotice = !refused && allowed !== true && line !== false && line != null && line !== "";
  const hasLength = duration !== undefined && Number.isFinite(duration) && duration > 0;
  const Mark = markIcons[kind];
  const onPicture = Boolean(poster);
  const link = (href && safeUrl(href, { schemes: ["http", "https"] })?.href) || address;

  return usePart(
    "div",
    "video-embed",
    cn(
      "@container/video-embed relative isolate grid w-full min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-[1fr_auto_1fr] overflow-hidden rounded-(--glowyx-video-embed-radius,--theme(--radius-xl)) bg-muted [print-color-adjust:exact]",
      // The outline is for forced colours, which take the ring away. The button's own is cut off by the box.
      "has-[>[data-slot=video-embed-button]:focus-visible]:outline-hidden has-[>[data-slot=video-embed-button]:focus-visible]:ring-(length:--glowyx-ring-width,3px) has-[>[data-slot=video-embed-button]:focus-visible]:ring-ring has-[>[data-slot=video-embed-button]:focus-visible]:ring-offset-[length:var(--glowyx-ring-offset,2px)] has-[>[data-slot=video-embed-button]:focus-visible]:ring-offset-background",
      "forced-colors:border",
      onPicture ? "text-white" : "text-foreground",
    ),
    {
      ...props,
      children: (
        <>
          {address !== undefined && !isOpen && (
            <a
              data-slot="video-embed-button"
              href={link}
              // It acts here, and only without a script does it lead somewhere.
              role={hydrated ? "button" : undefined}
              aria-describedby={hasNotice ? noticeId : undefined}
              onClick={open}
              onKeyDown={(event) => {
                if (event.key !== " ") return;
                event.preventDefault();
                if (!event.repeat) event.currentTarget.click();
              }}
              className="peer/press absolute inset-0 z-1 cursor-(--glowyx-cursor-action,pointer) rounded-[inherit] focus-visible:outline-hidden"
            >
              <span data-slot="video-embed-name" className="sr-only" suppressHydrationWarning>
                {words.button(title, kind, hasLength ? spokenTime(duration, spoken) : undefined)}
              </span>
            </a>
          )}
          {/* Holds the shape and lets the box grow with a long notice, which a ratio on the box doesn't in Safari. */}
          <span
            aria-hidden="true"
            data-slot="video-embed-shape"
            className="pointer-events-none col-start-1 row-span-3 row-start-1 block w-full"
            style={{ aspectRatio: ratio }}
          />
          <span
            aria-hidden="true"
            data-slot="video-embed-poster"
            className={cn("absolute inset-0 -z-1 block", isLoaded && "invisible print:visible")}
          >
            {onPicture ? (
              <Image
                src={poster}
                alt=""
                shape="square"
                className="size-full"
                fallback={<Blank />}
              />
            ) : (
              <Blank />
            )}
          </span>
          {/* The words stay in their place under the frame, or the box could change its height. */}
          <span
            aria-hidden="true"
            data-slot="video-embed-title"
            className={cn(
              "col-start-1 row-start-1 self-start px-4 pt-3 pb-8 font-medium text-sm",
              onPicture &&
                "bg-[linear-gradient(to_bottom,rgb(0_0_0/0.75),rgb(0_0_0/0.6)_calc(100%-2rem),transparent)]",
              isLoaded && "invisible print:visible",
            )}
          >
            <span data-slot="video-embed-title-text" className="wrap-anywhere line-clamp-2">
              {title}
            </span>
          </span>
          <span
            aria-hidden="true"
            data-slot="video-embed-mark"
            className={cn(
              "pointer-events-none col-start-1 row-start-2 flex min-h-14 items-center justify-center gap-2 self-center justify-self-center bg-(--glowyx-video-embed-fill,--theme(--color-primary)) font-medium text-primary-foreground text-sm print:hidden",
              "shadow-[0_0_2rem_color-mix(in_oklab,var(--glow-1,--theme(--color-primary))_55%,transparent)] transition-[scale,box-shadow] duration-150 motion-reduce:transition-none",
              "peer-hover/press:scale-105 peer-hover/press:shadow-[0_0_3rem_color-mix(in_oklab,var(--glow-1,--theme(--color-primary))_80%,transparent)] motion-reduce:peer-hover/press:scale-100",
              "rounded-full forced-colors:border [&_svg]:size-5",
              kind === "video" || isOpen ? "size-14" : "min-h-11 max-w-[calc(100%-2rem)] px-5 py-2",
              (isLoaded || refused) && "invisible",
            )}
          >
            {isOpen ? (
              <LoaderCircleIcon
                data-slot="video-embed-icon"
                className="animate-spin motion-reduce:animate-none"
              />
            ) : (
              <>
                {/* The middle of a triangle lies left of the middle of its box. */}
                <Mark
                  data-slot="video-embed-icon"
                  className={cn("shrink-0", kind === "video" && "translate-x-0.5 fill-current")}
                />
                {kind !== "video" && (
                  <span data-slot="video-embed-mark-text">{words.mark(kind)}</span>
                )}
              </>
            )}
          </span>
          <div
            data-slot="video-embed-foot"
            className={cn(
              "pointer-events-none z-2 col-start-1 row-start-3 flex min-w-0 flex-col justify-end",
              isLoaded && "invisible print:visible",
            )}
          >
            {hasLength && (
              <span
                aria-hidden="true"
                data-slot="video-embed-duration"
                className="m-2 self-end rounded-md bg-black/75 px-1.5 py-0.5 text-white text-xs tabular-nums forced-colors:border"
              >
                {formatClock(duration)}
              </span>
            )}
            {hasNotice && (
              <div
                id={noticeId}
                data-slot="video-embed-notice"
                className={cn(
                  "wrap-anywhere px-4 py-2 text-xs print:hidden [&_:is(a,button)]:pointer-events-auto [&_a]:underline [&_a]:underline-offset-4",
                  onPicture ? "bg-black/65" : "border-border border-t",
                )}
              >
                {line}
              </div>
            )}
            {!refused && (
              <span
                aria-hidden="true"
                data-slot="video-embed-address"
                className={cn(
                  "wrap-anywhere hidden px-4 py-2 text-xs print:block",
                  onPicture && "bg-black/65",
                )}
              >
                {link}
              </span>
            )}
          </div>
          {isOpen && (
            <iframe
              ref={frame}
              data-slot="video-embed-frame"
              title={title}
              allow={allow}
              // Without it some sites refuse to play, since they can't tell who asks.
              referrerPolicy="strict-origin-when-cross-origin"
              loading="lazy"
              onLoad={() =>
                setOpened((now) => (now && !now.loaded ? { ...now, loaded: true } : now))
              }
              className="absolute inset-0 z-3 size-full border-0 print:hidden"
              src={withParam(address, autoPlayParam)}
            />
          )}
        </>
      ),
    },
    ref,
    {
      "data-kind": kind,
      "data-open": isOpen ? "" : undefined,
      "data-loaded": isLoaded ? "" : undefined,
    },
  );
});

/** The surface without a picture. The mark stands on it, so it has no drawing of its own. */
function Blank() {
  return (
    <ImagePlaceholder render={<span />} tone="brand" className="rounded-none [&>svg]:hidden" />
  );
}
