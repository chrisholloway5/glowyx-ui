"use client";

import { cn } from "cn";
import {
  CaptionsIcon,
  CaptionsOffIcon,
  CastIcon,
  DownloadIcon,
  FastForwardIcon,
  GaugeIcon,
  PauseIcon,
  PictureInPicture2Icon,
  PlayIcon,
  RepeatIcon,
  RewindIcon,
  SettingsIcon,
  Volume2Icon,
  VolumeXIcon,
} from "lucide-react";
import {
  type ForwardedRef,
  Fragment,
  forwardRef,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type MediaState, type MediaStore, useMediaState } from "../../hooks/use-media-state.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useRemembered } from "../../hooks/use-remembered.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { isEditable, matchesHotkey } from "../../lib/hotkey.js";
import {
  type CaptionsBackdrop,
  type CaptionsChoice,
  type CaptionsSize,
  captionsOf,
} from "../../lib/media-captions.js";
import { formatClock, spokenTime } from "../../lib/media-time.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { observeSize } from "../../lib/observe-size.js";
import { type MediaCue, type MediaThumbnail, thumbnailAt } from "../../lib/webvtt.js";
import { Button, type ButtonProps } from "./button.js";
import {
  MediaButton,
  type MediaButtonProps,
  type MediaChapter,
  type MediaPlayerContextValue,
  useMediaPlayer,
} from "./media-player.js";
import {
  Menu,
  MenuContent,
  MenuGroupLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubTrigger,
  MenuTrigger,
} from "./menu.js";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.js";

/** What only Safari has on a video. */
interface SafariVideo extends HTMLVideoElement {
  webkitPresentationMode?: string | undefined;
  webkitSupportsPresentationMode?: ((mode: string) => boolean) | undefined;
  webkitSetPresentationMode?: ((mode: string) => void) | undefined;
  webkitCurrentPlaybackTargetIsWireless?: boolean | undefined;
  webkitShowPlaybackTargetPicker?: (() => void) | undefined;
}

/** Follows something of the element that its store doesn't know. */
function useElementState<T extends string | number | boolean>(
  element: HTMLMediaElement | null,
  /** The names of the events that may change it. */
  events: string,
  read: (element: SafariVideo) => T,
  none: T,
): T {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const names = events.split(" ");
      for (const name of names) element?.addEventListener(name, onChange);
      return () => {
        for (const name of names) element?.removeEventListener(name, onChange);
      };
    },
    [element, events],
  );
  return useSyncExternalStore(
    subscribe,
    () => (element ? read(element as SafariVideo) : none),
    () => none,
  );
}

/** The captions of the player around it. */
function useCaptions() {
  const player = useMediaPlayer();
  const { store, element } = player;
  const captions = captionsOf(store);
  useEffect(() => captions.watch(element), [captions, element]);
  const state = useSyncExternalStore(captions.subscribe, captions.getState, captions.getState);
  return { player, captions, ...state };
}

/** What is stored may be anything: another version of the app or another app wrote it. */
function readChoice(value: unknown): CaptionsChoice | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const { language, label, size, backdrop } = value as Record<string, unknown>;
  return {
    language: typeof language === "string" || language === null ? language : undefined,
    label: typeof label === "string" ? label : undefined,
    size: size === "sm" || size === "md" || size === "lg" ? size : undefined,
    backdrop: backdrop === "text" || backdrop === "solid" ? backdrop : undefined,
  };
}

/** The cues that are to be seen now, in the order in which they began. */
function useActiveCues(track: TextTrack | null): readonly TextTrackCue[] {
  const [cues, setCues] = useState<readonly TextTrackCue[]>([]);
  useEffect(() => {
    if (!track) return;
    const read = () => setCues(Array.from(track.activeCues ?? []));
    read();
    track.addEventListener("cuechange", read);
    return () => {
      track.removeEventListener("cuechange", read);
      setCues([]);
    };
  }, [track]);
  return cues;
}

/**
 * What the browser made of a cue's markup, as elements of ours. Of its tags only those that mean
 * something in a caption come along, and no attribute but a language.
 */
function draw(node: Node, key: number, showSpeakers: boolean): ReactNode {
  if (node.nodeType === 3) return node.nodeValue;
  const element = node as HTMLElement;
  const inside = Array.from(node.childNodes, (child, i) => draw(child, i, showSpeakers));
  switch (element.localName) {
    case "i":
    case "b":
    case "u":
    case "ruby":
    case "rt": {
      const Tag = element.localName;
      return <Tag key={key}>{inside}</Tag>;
    }
    case "span": {
      // Who speaks becomes a title, which nobody would find.
      const speaker = showSpeakers && element.title;
      return (
        <span key={key} lang={element.lang || undefined}>
          {speaker && (
            <span data-slot="media-captions-speaker" className="font-semibold">
              {speaker}:{" "}
            </span>
          )}
          {inside}
        </span>
      );
    }
    case "script":
    case "style":
      return null;
    default:
      return inside.length > 0 ? <Fragment key={key}>{inside}</Fragment> : null;
  }
}

function cueContent(cue: TextTrackCue, showSpeakers: boolean): ReactNode {
  const { getCueAsHTML, text } = cue as VTTCue;
  if (typeof getCueAsHTML !== "function") return text;
  const parts = Array.from(getCueAsHTML.call(cue).childNodes);
  return parts.map((part, i) => draw(part, i, showSpeakers));
}

/** Whether a cue asks for a place in the upper part, mostly because something below must be seen. */
function atTop(cue: TextTrackCue): boolean {
  const { line, snapToLines } = cue as VTTCue;
  return typeof line === "number" && line >= 0 && line < (snapToLines ? 5 : 50);
}

export interface MediaCaptionsOwnProps {
  /**
   * How large the words are, by the width of the player. `lg` is twice `md`. What somebody chooses in
   * MediaSettings wins over it. Default `"md"`.
   */
  size?: CaptionsSize | undefined;
  /**
   * The black behind the words: only behind each line, or a band over the whole width. What somebody
   * chooses in MediaSettings wins over it. Default `"text"`.
   */
  backdrop?: CaptionsBackdrop | undefined;
  /** Whether the name stands before the words when the file says who speaks. Default `true`. */
  showSpeakers?: boolean | undefined;
  /**
   * Keeps the language, the size and the backdrop under this name in the browser. It may be the
   * player's own `storageKey`.
   */
  storageKey?: string | undefined;
  /** Words from elsewhere, such as live speech recognition. They take the place of the file's. */
  children?: ReactNode | undefined;
}

export type MediaCaptionsProps = MediaCaptionsOwnProps &
  Omit<PartProps<"div">, keyof MediaCaptionsOwnProps>;

/** By the width of the player, so that they grow in full screen. */
const captionSizes = {
  sm: "text-[clamp(0.75rem,2.4cqi,1.875rem)]",
  md: "text-[clamp(0.875rem,3.2cqi,2.5rem)]",
  lg: "text-[clamp(1.75rem,6.4cqi,5rem)]",
} as const;
const cardSizes = { sm: "text-sm", md: "text-base", lg: "text-[2rem]" } as const;

const captionBackdrops = {
  // On the lines and not on their box: each is as wide as its words.
  text: "[&>span]:box-decoration-clone [&>span]:rounded-[0.2em] [&>span]:bg-black/80 [&>span]:px-[0.4em] [&>span]:py-[0.03em] forced-colors:[&>span]:bg-[Canvas]",
  solid: "w-full max-w-none bg-black/80 px-[1em] py-[0.4em] forced-colors:bg-[Canvas]",
} as const;

/**
 * Writes the captions over the picture, above the bar while that shows. Beside a sound they are a line
 * on the card. Put it after MediaControls, or the shade of the bar lies over the words.
 */
export const MediaCaptions = forwardRef<HTMLDivElement, MediaCaptionsProps>(function MediaCaptions(
  { size = "md", backdrop = "text", showSpeakers = true, storageKey, children, ...props },
  ref,
) {
  const { player, captions, current, drawn, look, chosen } = useCaptions();
  const { surface, element, container } = player;
  const over = surface === "over-video";

  useEffect(() => captions.draw({ size, backdrop }), [captions, size, backdrop]);

  // The player keeps its volume and speed under the name itself.
  const { value, setValue, known } = useRemembered<CaptionsChoice | null>(
    storageKey && `${storageKey}:captions`,
    { defaultValue: null, parse: readChoice },
  );
  const stored = useRef(value);
  const kept = useRef<CaptionsChoice | null>(null);
  useEffect(() => {
    stored.current = value;
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: under another key there is another choice.
  useEffect(() => {
    if (known && stored.current) captions.restore(stored.current);
  }, [captions, known, storageKey]);
  useEffect(() => {
    // Under another key it is nobody's choice yet.
    if (!chosen || chosen === kept.current) return;
    kept.current = chosen;
    setValue(chosen);
  }, [chosen, setValue]);

  // The bar is one row or two, by the room that it has.
  const box = useRef<HTMLDivElement>(null);
  const cues = useActiveCues(drawn && !children ? current : null);
  const shows = Boolean(children) || (drawn && current !== null);
  useEffect(() => {
    const bar =
      shows && over && element && container.current?.querySelector("[data-slot=media-controls]");
    if (!bar) return;
    return observeSize(bar, ({ height }) => {
      // Its upper padding is only the shade.
      const shade = Number.parseFloat(getComputedStyle(bar).paddingTop) || 0;
      box.current?.style.setProperty("--glowyx-media-captions-rise", `${height - shade}px`);
    });
  }, [shows, over, element, container]);

  const looks = { size: look?.size ?? size, backdrop: look?.backdrop ?? backdrop };
  const line = (key: number, words: ReactNode, lang?: string) => (
    <div
      key={key}
      data-slot="media-captions-cue"
      // A caption goes the way of its own language, whatever the page's.
      dir="auto"
      lang={lang}
      className={cn(
        "wrap-break-word max-w-[92%] whitespace-pre-line text-balance text-center font-medium leading-[1.45]",
        over && captionBackdrops[looks.backdrop],
      )}
    >
      <span>{words}</span>
    </div>
  );
  const top: ReactNode[] = [];
  const bottom: ReactNode[] = [];
  if (children) bottom.push(line(0, children));
  else
    cues.forEach((cue, i) => {
      const words = line(i, cueContent(cue, showSpeakers), current?.language || undefined);
      (over && atTop(cue) ? top : bottom).push(words);
    });

  const part = usePart(
    "div",
    "media-captions",
    over
      ? "@container pointer-events-none absolute inset-0 flex flex-col overflow-hidden rounded-[inherit] text-white forced-colors:text-[CanvasText]"
      : // Room for two lines, so that the card keeps its height from one caption to the next.
        cn("flex min-h-[3lh] flex-col items-center px-4 py-2", cardSizes[looks.size]),
    {
      ...props,
      children: over ? (
        <>
          <div
            data-slot="media-captions-top"
            className={cn("flex flex-col items-center gap-1 pt-[2cqi]", captionSizes[looks.size])}
          >
            {top}
          </div>
          <div
            data-slot="media-captions-bottom"
            className={cn(
              "mt-auto flex flex-col items-center gap-1 pb-[max(0.75rem,2.5cqi)] transition-[translate] duration-200 motion-reduce:transition-none",
              "group-has-[[data-slot=media-controls]:not([data-hidden])]/media:-translate-y-(--glowyx-media-captions-rise,0px)",
              captionSizes[looks.size],
            )}
          >
            {bottom}
          </div>
        </>
      ) : (
        bottom
      ),
    },
    useMergedRefs(box, ref) as unknown as ForwardedRef<HTMLElement>,
    {
      // A screen reader would read them over the sound that they repeat.
      "aria-hidden": true,
      "data-size": looks.size,
      "data-backdrop": looks.backdrop,
    },
  );
  return shows ? part : null;
});

/** What a finished button takes: MediaButton's props, with a name that it has already. */
type FinishedButtonProps<Own> = Own &
  Omit<MediaButtonProps, "label" | "shortcut" | "aria-pressed" | keyof Own>;

interface NamedProps {
  /** What it does: its name, and the words of its tooltip. */
  label?: string | undefined;
}

/** A line under the icon says that it is on, beside `aria-pressed`: a colour alone would not do. */
const onClasses =
  "data-on:relative data-on:after:absolute data-on:after:bottom-[15%] data-on:after:h-0.5 data-on:after:w-[45%] data-on:after:rounded-full data-on:after:bg-primary forced-colors:data-on:after:bg-[Highlight]";

/** The caller's handler, and then ours unless it was prevented. */
function pressFirst(theirs: ButtonProps["onClick"], ours: () => void): ButtonProps["onClick"] {
  return (event) => {
    theirs?.(event);
    if (!event.defaultPrevented) ours();
  };
}

/** The dark tokens for a menu over a film, which has no light mode. */
const menuClasses = ({ surface }: MediaPlayerContextValue) =>
  surface === "over-video" ? "dark" : undefined;

/** The name of a track: its own, or that of its language in the reader's words. */
function trackName(track: TextTrack, locale: Intl.LocalesArgument, otherwise: string): string {
  if (track.label) return track.label;
  try {
    const names = new Intl.DisplayNames(locale as Intl.LocalesArgument & string, {
      type: "language",
    });
    return (track.language && names.of(track.language)) || otherwise;
  } catch {
    // The file's author may have written anything there.
    return track.language || otherwise;
  }
}

/** The languages of the captions, and none. */
function CaptionLanguages({ label, offLabel }: { label: string; offLabel: string }) {
  const { player, captions, tracks, current } = useCaptions();
  return (
    <MenuRadioGroup
      value={current ? tracks.indexOf(current) : -1}
      onValueChange={(index: number) => captions.choose(tracks[index] ?? null)}
    >
      <MenuGroupLabel>{label}</MenuGroupLabel>
      <MenuRadioItem value={-1}>{offLabel}</MenuRadioItem>
      {tracks.map((track, index) => {
        const name = trackName(track, player.locale, `${label} ${index + 1}`);
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: two may have one name, and the list only grows at its end.
          <MenuRadioItem key={`${index} ${name}`} value={index}>
            {/* Without a name of its own it has one in the reader's language. */}
            <span dir="auto" lang={(track.label && track.language) || undefined}>
              {name}
            </span>
          </MenuRadioItem>
        );
      })}
    </MenuRadioGroup>
  );
}

export interface MediaCaptionsToggleOwnProps {
  /** Its name, and the words of its tooltip. Default `"Captions"`. */
  label?: string | undefined;
  /** The first entry of the menu, for no captions. Default `"Off"`. */
  offLabel?: string | undefined;
}

export type MediaCaptionsToggleProps = FinishedButtonProps<MediaCaptionsToggleOwnProps>;

/**
 * Turns the captions on and off, or opens a menu where there are several languages. The key C does it
 * too. Without captions it draws nothing.
 */
export const MediaCaptionsToggle = forwardRef<HTMLElement, MediaCaptionsToggleProps>(
  function MediaCaptionsToggle(
    { label = "Captions", offLabel = "Off", children, className, ...props },
    ref,
  ) {
    const { player, captions, tracks, current } = useCaptions();
    const { container, shortcuts } = player;
    const some = tracks.length > 0;

    useEffect(() => {
      const root = container.current;
      if (!root || !shortcuts || !some) return;
      const onKeyDown = (event: KeyboardEvent) => {
        const target = event.target as Element;
        if (event.defaultPrevented || event.repeat || !matchesHotkey(event, "c")) return;
        // Letters write in a field, and find an entry in a menu.
        const popup = target.closest("[role^=menu],[role=listbox],[role=dialog]");
        if (isEditable(target) || (popup && popup !== root && root.contains(popup))) return;
        event.preventDefault();
        captions.toggle();
      };
      root.addEventListener("keydown", onKeyDown);
      return () => root.removeEventListener("keydown", onKeyDown);
    }, [container, shortcuts, some, captions]);

    if (!some) return null;
    const Icon = current ? CaptionsIcon : CaptionsOffIcon;
    const shared = {
      label,
      shortcut: "c",
      "data-slot": "media-captions-toggle",
      "data-on": current ? "" : undefined,
      className: mergeClassName(onClasses, className),
      children: children ?? <Icon aria-hidden="true" />,
    };
    if (tracks.length === 1)
      return (
        <MediaButton
          ref={ref}
          {...shared}
          aria-pressed={current !== null}
          {...props}
          onClick={pressFirst(props.onClick, captions.toggle)}
        />
      );
    return (
      <Menu>
        <MenuTrigger
          ref={ref as ForwardedRef<HTMLButtonElement>}
          render={<MediaButton {...shared} {...props} />}
        />
        <MenuContent
          side="top"
          align="end"
          sideOffset={8}
          container={container}
          className={menuClasses(player)}
        >
          <CaptionLanguages label={label} offLabel={offLabel} />
        </MenuContent>
      </Menu>
    );
  },
);

/** One of the choices that belong to your app. */
export interface MediaChoice {
  value: string;
  label: string;
  /** Stands muted at its end, such as "720p" beside "Automatic". */
  detail?: string | undefined;
}

export interface MediaSettingsLabels {
  /** The button. */
  settings: string;
  speed: string;
  quality: string;
  audio: string;
  captions: string;
  captionsOff: string;
  captionsSize: string;
  captionsBackdrop: string;
  /** The three sizes. */
  sm: string;
  md: string;
  lg: string;
  /** The two backdrops. */
  text: string;
  solid: string;
}

const defaultSettingsLabels: MediaSettingsLabels = {
  settings: "Settings",
  speed: "Speed",
  quality: "Quality",
  audio: "Sound track",
  captions: "Captions",
  captionsOff: "Off",
  captionsSize: "Text size",
  captionsBackdrop: "Backdrop",
  sm: "Small",
  md: "Medium",
  lg: "Large",
  text: "Behind the words",
  solid: "Full width",
};

export interface MediaSettingsOwnProps {
  /** The speeds to choose from. With fewer than two there is no such choice. Default from 0.5 to 2. */
  speeds?: readonly number[] | undefined;
  /** The qualities that your streaming library offers. */
  qualities?: readonly MediaChoice[] | undefined;
  /** The `value` of the quality that is chosen. */
  quality?: string | undefined;
  onQualityChange?: ((quality: string) => void) | undefined;
  /** The sound tracks that your streaming library offers, such as other languages. */
  audioTracks?: readonly MediaChoice[] | undefined;
  /** The `value` of the sound track that is chosen. */
  audioTrack?: string | undefined;
  onAudioTrackChange?: ((audioTrack: string) => void) | undefined;
  /** Your words in place of the English ones. */
  labels?: Partial<MediaSettingsLabels> | undefined;
  /** Items of your own at the end of the menu, such as a MenuItem. */
  children?: ReactNode | undefined;
}

export type MediaSettingsProps = FinishedButtonProps<MediaSettingsOwnProps>;

const defaultSpeeds = [0.5, 0.75, 1, 1.25, 1.5, 2];

/** "1.5×" as the reader writes a number. It stands in a `bdi`, or a page in Arabic would show "×1.5". */
const speedText = (rate: number, locale: Intl.LocalesArgument) =>
  `${new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(rate)}×`;

interface Setting {
  id: string;
  label: string;
  /** What is chosen now. */
  now: string | undefined;
  choices: ReactElement;
}

/** The choices of one kind. */
function Choices<Value extends string | number>({
  label,
  value,
  options,
  onChoose,
}: {
  label: string;
  value: Value | undefined;
  options: readonly { value: Value; label: string; detail?: string | undefined }[];
  onChoose: ((value: Value) => void) | undefined;
}) {
  return (
    <MenuRadioGroup
      // Without a value the menu would keep one of its own.
      value={value ?? null}
      onValueChange={(next: Value | null) => next !== null && onChoose?.(next)}
    >
      <MenuGroupLabel>{label}</MenuGroupLabel>
      {options.map((option) => (
        <MenuRadioItem key={option.value} value={option.value}>
          <bdi>{option.label}</bdi>
          {option.detail && (
            <span data-slot="media-settings-detail" className="text-muted-foreground">
              {option.detail}
            </span>
          )}
        </MenuRadioItem>
      ))}
    </MenuRadioGroup>
  );
}

/** A menu for speed, quality, sound track and captions: whatever of it there is to choose. */
export const MediaSettings = forwardRef<HTMLElement, MediaSettingsProps>(function MediaSettings(
  {
    speeds = defaultSpeeds,
    qualities = [],
    quality,
    onQualityChange,
    audioTracks = [],
    audioTrack,
    onAudioTrackChange,
    labels,
    children,
    ...props
  },
  ref,
) {
  const { player, captions, tracks, current, look } = useCaptions();
  const { store, locale, container } = player;
  const { rate, live } = useMediaState(store, ({ rate, live }) => ({ rate, live }));
  const words = { ...defaultSettingsLabels, ...labels };
  const nameOf = (options: readonly MediaChoice[], value: string | undefined) => {
    const chosen = options.find((option) => option.value === value);
    return chosen?.detail ? `${chosen.label} (${chosen.detail})` : chosen?.label;
  };

  const settings: Setting[] = [];
  // A stream comes only as fast as it happens.
  if (speeds.length > 1 && !live)
    settings.push({
      id: "speed",
      label: words.speed,
      now: speedText(rate, locale),
      choices: (
        <Choices
          label={words.speed}
          value={rate}
          options={speeds.map((value) => ({ value, label: speedText(value, locale) }))}
          onChoose={store.actions.setRate}
        />
      ),
    });
  if (qualities.length > 1)
    settings.push({
      id: "quality",
      label: words.quality,
      now: nameOf(qualities, quality),
      choices: (
        <Choices
          label={words.quality}
          value={quality}
          options={qualities}
          onChoose={onQualityChange}
        />
      ),
    });
  if (audioTracks.length > 1)
    settings.push({
      id: "audio",
      label: words.audio,
      now: nameOf(audioTracks, audioTrack),
      choices: (
        <Choices
          label={words.audio}
          value={audioTrack}
          options={audioTracks}
          onChoose={onAudioTrackChange}
        />
      ),
    });
  if (tracks.length > 0)
    settings.push({
      id: "captions",
      label: words.captions,
      now: current ? trackName(current, locale, words.captions) : words.captionsOff,
      choices: (
        <>
          <CaptionLanguages label={words.captions} offLabel={words.captionsOff} />
          {/* The browser's own captions follow the system's settings, not ours. */}
          {look && (
            <>
              <MenuSeparator />
              <Choices
                label={words.captionsSize}
                value={look.size}
                options={(["sm", "md", "lg"] as const).map((value) => ({
                  value,
                  label: words[value],
                }))}
                onChoose={(size) => captions.setLook({ size })}
              />
              <MenuSeparator />
              <Choices
                label={words.captionsBackdrop}
                value={look.backdrop}
                options={(["text", "solid"] as const).map((value) => ({
                  value,
                  label: words[value],
                }))}
                onChoose={(backdrop) => captions.setLook({ backdrop })}
              />
            </>
          )}
        </>
      ),
    });

  if (settings.length === 0 && !children) return null;
  const [only] = settings;
  const className = menuClasses(player);
  return (
    <Menu>
      <MenuTrigger
        ref={ref as ForwardedRef<HTMLButtonElement>}
        render={
          <MediaButton label={words.settings} data-slot="media-settings" {...props}>
            <SettingsIcon aria-hidden="true" />
          </MediaButton>
        }
      />
      <MenuContent
        side="top"
        align="end"
        sideOffset={8}
        container={container}
        className={cn("min-w-52", className)}
      >
        {settings.length === 1 && only
          ? only.choices
          : settings.map(({ id, label, now, choices }) => (
              <MenuSub key={id}>
                <MenuSubTrigger>
                  <span>{label}</span>
                  <span
                    data-slot="media-settings-now"
                    className="flex-1 ps-3 text-end text-muted-foreground"
                  >
                    <bdi>{now}</bdi>
                  </span>
                </MenuSubTrigger>
                <MenuContent container={container} className={className}>
                  {choices}
                </MenuContent>
              </MenuSub>
            ))}
        {children && settings.length > 0 && <MenuSeparator />}
        {children}
      </MenuContent>
    </Menu>
  );
});

export interface MediaSpeedOwnProps {
  /** The speeds that it goes round, in order. With fewer than two it draws nothing. Default `[1, 1.5, 2]`. */
  speeds?: readonly number[] | undefined;
  /** Its name, with the speed as "1.5×". Default `Speed 1.5×`. */
  label?: ((speed: string) => string) | undefined;
}

export type MediaSpeedProps = FinishedButtonProps<MediaSpeedOwnProps>;

/** Goes to the next speed with each press. A live stream has none. */
export const MediaSpeed = forwardRef<HTMLElement, MediaSpeedProps>(function MediaSpeed(
  { speeds = [1, 1.5, 2], label = (speed) => `Speed ${speed}`, className, ...props },
  ref,
) {
  const { store, locale } = useMediaPlayer();
  const { rate, live } = useMediaState(store, ({ rate, live }) => ({ rate, live }));
  if (speeds.length < 2 || live) return null;
  const text = speedText(rate, locale);
  // From a speed that isn't among them to the next faster one, and from the fastest to the start.
  const next = speeds[speeds.indexOf(rate) + 1] ?? speeds[0] ?? 1;
  const faster = speeds.includes(rate) ? next : (speeds.find((speed) => speed > rate) ?? next);
  return (
    <MediaButton
      ref={ref}
      data-slot="media-speed"
      label={label(text)}
      {...props}
      className={mergeClassName("w-auto min-w-[6ch] px-1 font-semibold tabular-nums", className)}
      onClick={pressFirst(props.onClick, () => store.actions.setRate(faster))}
    >
      {props.children ?? <bdi suppressHydrationWarning>{text}</bdi>}
    </MediaButton>
  );
});

/**
 * Which chapter it is in, by its place in the list. `-1` before the first. A player that was sent to 10
 * can say 9.999999.
 */
const chapterIndex = (chapters: readonly MediaChapter[], time: number) =>
  chapters.filter(({ start }) => start <= time + 0.001).length - 1;

export interface MediaChaptersOwnProps {
  /** The chapters. Default the player's own. */
  chapters?: readonly MediaChapter[] | undefined;
  /**
   * The store that you gave to the player. With it the list may stand outside of the player, such as
   * beside it.
   */
  store?: MediaStore | undefined;
  /** One below the other, or in a row that scrolls sideways. Default `"list"`. */
  layout?: "list" | "row" | undefined;
  /** Small pictures, from `parseVtt`: the same as for MediaSeek. */
  thumbnails?: readonly MediaCue[] | undefined;
  /** The address of the file they came from, where the pictures' own addresses start. */
  thumbnailsUrl?: string | undefined;
  /** Names the list. Default `"Chapters"`. */
  label?: string | undefined;
  /** The name of a button. The time is in words already. Default `Chapter 2, The first cut, from 1 minute 5 seconds`. */
  chapterLabel?: ((number: number, name: string, time: string) => string) | undefined;
  /** The language of times that are read aloud. Default the player's, or the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
}

export type MediaChaptersProps = MediaChaptersOwnProps &
  Omit<PartProps<"ol">, keyof MediaChaptersOwnProps | "children">;

/** The chapters as a list of buttons. A press goes there, and leaves it playing or paused. */
export const MediaChapters = forwardRef<HTMLOListElement, MediaChaptersProps>(
  function MediaChapters({ store, ...props }, ref) {
    return store ? (
      <ChapterList ref={ref} store={store} {...props} />
    ) : (
      <PlayerChapters ref={ref} {...props} />
    );
  },
);

const PlayerChapters = forwardRef<HTMLOListElement, Omit<MediaChaptersProps, "store">>(
  function PlayerChapters(props, ref) {
    const { store, chapters, locale } = useMediaPlayer();
    return (
      <ChapterList
        ref={ref}
        store={store}
        {...props}
        chapters={props.chapters ?? chapters}
        locale={props.locale ?? locale}
      />
    );
  },
);

const defaultChapterLabel = (number: number, name: string, time: string) =>
  `Chapter ${number}, ${name}, from ${time}`;

const ChapterList = forwardRef<HTMLOListElement, MediaChaptersProps & { store: MediaStore }>(
  function ChapterList(
    {
      chapters = [],
      store,
      layout = "list",
      thumbnails,
      thumbnailsUrl,
      label = "Chapters",
      chapterLabel = defaultChapterLabel,
      locale: givenLocale,
      ...props
    },
    ref,
  ) {
    const locale = useFormatLocale(givenLocale);
    const still = useReducedMotion();
    const list = [...chapters].sort((a, b) => a.start - b.start);
    const now = useMediaState(store, ({ time }) => chapterIndex(list, time));
    const box = useRef<HTMLOListElement>(null);
    const row = layout === "row";

    // The row goes along with the recording, unless a mouse or the keyboard is in it: a press leaves the
    // focus there, and a finger the hover. Only the row moves, not the page.
    useEffect(() => {
      const line = box.current;
      const item = line?.children[now];
      if (!row || !line || !item || line.querySelector(":focus-visible")) return;
      if (line.matches(":hover") && window.matchMedia?.("(hover: hover)").matches) return;
      const room = line.getBoundingClientRect();
      const place = item.getBoundingClientRect();
      const left =
        place.left < room.left
          ? place.left - room.left
          : Math.max(0, Math.min(place.right - room.right, place.left - room.left));
      if (left !== 0) line.scrollBy?.({ left, behavior: still ? "instant" : "smooth" });
    }, [now, row, still]);

    const hours = (list[list.length - 1]?.start ?? 0) >= 3600;
    const part = usePart(
      "ol",
      "media-chapters",
      row
        ? "flex min-w-0 snap-x scroll-px-1 gap-2 overflow-x-auto overscroll-x-contain p-1"
        : "flex min-w-0 flex-col gap-0.5",
      {
        ...props,
        children: list.map((chapter, i) => {
          const picture = thumbnails && thumbnailAt(thumbnails, chapter.start, thumbnailsUrl);
          // Around the name that is seen, so that who speaks to the computer can say that.
          const said = chapterLabel(i + 1, chapter.text, spokenTime(chapter.start, locale));
          const cut = said.indexOf(chapter.text);
          const [before, after] =
            cut < 0
              ? [`${said} `, ""]
              : [said.slice(0, cut), said.slice(cut + chapter.text.length)];
          return (
            <li
              // Two may begin at once or have one name, but not both.
              key={`${chapter.start} ${chapter.text}`}
              data-slot="media-chapters-item"
              className={row ? "flex w-40 shrink-0 snap-start" : "flex"}
            >
              <button
                type="button"
                data-slot="media-chapters-button"
                aria-current={i === now ? "true" : undefined}
                onClick={() => store.actions.seek(chapter.start)}
                className={cn(
                  "group/chapter relative flex min-w-0 flex-1 cursor-(--glowyx-cursor-action,pointer) gap-3 rounded-md p-2 text-start text-sm transition-colors duration-150 hover:bg-muted motion-reduce:transition-none",
                  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset",
                  "aria-[current=true]:bg-primary/10 forced-colors:aria-[current=true]:outline-1 forced-colors:aria-[current=true]:outline-[Highlight] forced-colors:aria-[current=true]:outline-solid",
                  // The wash alone is too faint to tell which one it is.
                  "before:absolute before:rounded-full aria-[current=true]:before:bg-primary forced-colors:aria-[current=true]:before:bg-[Highlight]",
                  row
                    ? "flex-col gap-2 before:inset-x-2 before:top-0 before:h-0.5"
                    : "items-center ps-3 before:inset-y-2 before:start-0 before:w-0.5",
                )}
              >
                {picture && <ChapterPicture {...picture} room={row ? 144 : 96} />}
                <span
                  data-slot="media-chapters-text"
                  className="wrap-break-word relative min-w-0 flex-1 group-aria-[current=true]/chapter:font-medium"
                >
                  <span className="sr-only" data-slot="media-chapters-before">
                    {before}
                  </span>
                  {chapter.text}
                  <span
                    className="sr-only"
                    data-slot="media-chapters-after"
                    suppressHydrationWarning
                  >
                    {after}
                  </span>
                </span>
                <span
                  // The name has it in words.
                  aria-hidden="true"
                  data-slot="media-chapters-time"
                  dir="ltr"
                  className="shrink-0 text-start text-muted-foreground text-xs tabular-nums"
                >
                  {formatClock(chapter.start, { hours })}
                </span>
              </button>
            </li>
          );
        }),
      },
      useMergedRefs(box, ref) as unknown as ForwardedRef<HTMLElement>,
      { "aria-label": label, "data-layout": layout },
    );
    return list.length > 0 ? part : null;
  },
);

/** A picture, or its part of a large one, drawn as wide as there is room for. */
function ChapterPicture({
  src,
  x,
  y,
  width: own,
  height,
  room,
}: MediaThumbnail & { room: number }) {
  const url = `url(${JSON.stringify(src)})`;
  return (
    <span
      data-slot="media-chapters-picture"
      // From the left in each script: the part is cut out by its pixels.
      dir="ltr"
      className="block shrink-0 overflow-hidden rounded-sm bg-center bg-cover bg-muted"
      style={{
        width: room,
        height: own && height ? (room * height) / own : (room * 9) / 16,
        backgroundImage: own ? undefined : url,
      }}
    >
      {own && (
        <span
          data-slot="media-chapters-part"
          className="block origin-top-left"
          style={{
            width: own,
            height,
            backgroundImage: url,
            backgroundPosition: `${-x}px ${-y}px`,
            scale: String(room / own),
          }}
        />
      )}
    </span>
  );
}

/** How far behind may still be called now, in seconds. Streams come in pieces of a few seconds. */
const BEHIND = 10;

/** Whether what is seen isn't what happens now. */
function isBehind({ seekable, time, paused }: MediaState): boolean {
  // A camera or a call can't be sought: it is behind only while it stands still.
  return seekable && seekable.end > seekable.start ? seekable.end - time > BEHIND : paused;
}

export interface MediaLiveOwnProps {
  /** While what is seen happens now. Default the player's own word, `"Live"`. */
  label?: string | undefined;
  /** The name of the button while it is behind. Default `"Go to live"`. */
  behindLabel?: string | undefined;
}

export type MediaLiveProps = MediaLiveOwnProps & Omit<ButtonProps, "aria-label" | "children">;

/** Says that it is live, and leads back to now when one has fallen behind. Draws nothing for a recording. */
export const MediaLive = forwardRef<HTMLElement, MediaLiveProps>(function MediaLive(
  { label, behindLabel = "Go to live", className, ...props },
  ref,
) {
  const { store, labels, size } = useMediaPlayer();
  const { live, behind } = useMediaState(store, (state) => ({
    live: state.live,
    behind: isBehind(state),
  }));
  if (!live) return null;
  const word = label ?? labels.live;
  return (
    <Button
      ref={ref}
      data-slot="media-live"
      data-behind={behind ? "" : undefined}
      variant="ghost"
      size={size === "lg" ? "md" : "sm"}
      aria-label={behind ? behindLabel : word}
      className={mergeClassName(
        "gap-1.5 px-2.5 group-data-native/media:invisible data-behind:text-muted-foreground",
        className,
      )}
      {...props}
      onClick={pressFirst(props.onClick, () => {
        const { seekable } = store.getState();
        if (seekable) store.actions.seek(seekable.end);
        store.actions.play();
      })}
    >
      <span
        aria-hidden="true"
        data-slot="media-live-dot"
        className={cn(
          "size-2 rounded-full",
          behind
            ? "border-2 border-current"
            : "bg-destructive [print-color-adjust:exact] forced-colors:bg-[Highlight]",
        )}
      />
      <span>{word}</span>
    </Button>
  );
});

export type MediaPictureInPictureProps = FinishedButtonProps<NamedProps>;

const pictureEvents =
  "enterpictureinpicture leavepictureinpicture webkitpresentationmodechanged loadedmetadata emptied resize";

const canFloat = (video: SafariVideo) =>
  video.localName === "video" &&
  !video.disablePictureInPicture &&
  Boolean(
    (video.ownerDocument.pictureInPictureEnabled && video.requestPictureInPicture) ||
      video.webkitSupportsPresentationMode?.("picture-in-picture"),
  ) &&
  // Only a sound, in a video element.
  !(video.readyState > 0 && video.videoWidth === 0);

const floats = (video: SafariVideo) =>
  (video.getRootNode() as Document).pictureInPictureElement === video ||
  video.webkitPresentationMode === "picture-in-picture";

function float(video: SafariVideo): void {
  const on = floats(video);
  if (video.ownerDocument.pictureInPictureEnabled && video.requestPictureInPicture) {
    // It says no when the press was too long ago, or the window was closed at the same moment.
    const asked = on ? video.ownerDocument.exitPictureInPicture() : video.requestPictureInPicture();
    Promise.resolve(asked).catch(() => {});
  } else video.webkitSetPresentationMode?.(on ? "inline" : "picture-in-picture");
}

/** Moves the picture to a small window over everything else. Where that can't be done it draws nothing. */
export const MediaPictureInPicture = forwardRef<HTMLElement, MediaPictureInPictureProps>(
  function MediaPictureInPicture(
    { label = "Picture in picture", children, className, ...props },
    ref,
  ) {
    const { element } = useMediaPlayer();
    const able = useElementState(element, pictureEvents, canFloat, false);
    const on = useElementState(element, pictureEvents, floats, false);
    // Before that there is no picture, and the browser would refuse.
    const ready = useElementState(element, pictureEvents, (video) => video.readyState > 0, false);
    if (!able) return null;
    return (
      <MediaButton
        ref={ref}
        data-slot="media-picture-in-picture"
        data-on={on ? "" : undefined}
        label={label}
        aria-pressed={on}
        disabled={!ready}
        focusableWhenDisabled
        className={mergeClassName(onClasses, className)}
        {...props}
        onClick={pressFirst(props.onClick, () => element && float(element as SafariVideo))}
      >
        {children ?? <PictureInPicture2Icon aria-hidden="true" />}
      </MediaButton>
    );
  },
);

type RemoteState = "none" | "disconnected" | "connecting" | "connected";

/** Whether there is a screen to send it to, and whether it is there. */
function useRemote(element: HTMLMediaElement | null): RemoteState {
  const [state, setState] = useState<RemoteState>("none");
  useEffect(() => {
    const media = element as SafariVideo | null;
    if (!media || media.disableRemotePlayback) return;
    let found = false;

    if (media.webkitShowPlaybackTargetPicker) {
      const read = () =>
        setState(
          media.webkitCurrentPlaybackTargetIsWireless
            ? "connected"
            : found
              ? "disconnected"
              : "none",
        );
      const onScreens = (event: Event) => {
        found = (event as Event & { availability?: string }).availability === "available";
        read();
      };
      media.addEventListener("webkitplaybacktargetavailabilitychanged", onScreens);
      media.addEventListener("webkitcurrentplaybacktargetiswirelesschanged", read);
      return () => {
        media.removeEventListener("webkitplaybacktargetavailabilitychanged", onScreens);
        media.removeEventListener("webkitcurrentplaybacktargetiswirelesschanged", read);
        setState("none");
      };
    }

    const { remote } = media;
    if (typeof remote?.watchAvailability !== "function") return;
    let stopped = false;
    let watch: number | undefined;
    const read = () => {
      if (!stopped) setState(remote.state !== "disconnected" || found ? remote.state : "none");
    };
    const events = ["connecting", "connect", "disconnect"];
    for (const type of events) remote.addEventListener(type, read);
    remote
      .watchAvailability((available) => {
        found = available;
        read();
      })
      .then(
        (id) => {
          if (stopped) remote.cancelWatchAvailability(id).catch(() => {});
          else watch = id;
        },
        (reason: unknown) => {
          // It can't keep looking, but does look when it is asked.
          found = (reason as Error | undefined)?.name === "NotSupportedError";
          read();
        },
      );
    return () => {
      stopped = true;
      for (const type of events) remote.removeEventListener(type, read);
      if (watch !== undefined) remote.cancelWatchAvailability(watch).catch(() => {});
      setState("none");
    };
  }, [element]);
  return state;
}

export type MediaRemoteProps = FinishedButtonProps<NamedProps>;

/** Sends it to a television or a loudspeaker nearby. Without one in reach it draws nothing. */
export const MediaRemote = forwardRef<HTMLElement, MediaRemoteProps>(function MediaRemote(
  { label = "Play on another screen", children, className, ...props },
  ref,
) {
  const { element } = useMediaPlayer();
  const state = useRemote(element);
  if (state === "none") return null;
  return (
    <MediaButton
      ref={ref}
      data-slot="media-remote"
      data-on={state === "connected" ? "" : undefined}
      label={label}
      aria-pressed={state === "connected"}
      aria-busy={state === "connecting" || undefined}
      className={mergeClassName(onClasses, className)}
      {...props}
      onClick={pressFirst(props.onClick, () => {
        const media = element as SafariVideo | null;
        if (media?.webkitShowPlaybackTargetPicker) media.webkitShowPlaybackTargetPicker();
        // It rejects when nobody chooses a screen.
        else media?.remote.prompt().catch(() => {});
      })}
    >
      {children ?? <CastIcon aria-hidden="true" />}
    </MediaButton>
  );
});

export type MediaLoopProps = FinishedButtonProps<NamedProps>;

/** Plays it again and again. A live stream has no end, and there it draws nothing. */
export const MediaLoop = forwardRef<HTMLElement, MediaLoopProps>(function MediaLoop(
  { label = "Repeat", children, className, ...props },
  ref,
) {
  const { element, store } = useMediaPlayer();
  const live = useMediaState(store, (state) => state.live);
  // No event tells of it, and your own code may set it too.
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!element) return () => {};
      const observer = new MutationObserver(onChange);
      observer.observe(element, { attributeFilter: ["loop"] });
      return () => observer.disconnect();
    },
    [element],
  );
  const on = useSyncExternalStore(
    subscribe,
    () => element?.loop ?? false,
    () => false,
  );
  if (live) return null;
  return (
    <MediaButton
      ref={ref}
      data-slot="media-loop"
      data-on={on ? "" : undefined}
      label={label}
      aria-pressed={on}
      className={mergeClassName(onClasses, className)}
      {...props}
      onClick={pressFirst(props.onClick, () => {
        // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
        if (element) element.loop = !element.loop;
      })}
    >
      {children ?? <RepeatIcon aria-hidden="true" />}
    </MediaButton>
  );
});

export interface MediaDownloadOwnProps {
  /** The address of the file. */
  href: string;
  /** The name that the file gets, or `true` for its own. Default `true`. */
  download?: string | boolean | undefined;
  /** Its name, and the words of its tooltip. Default `"Download"`. */
  label?: string | undefined;
  /** Whether the label shows in a tooltip. Default `true`. */
  tooltip?: boolean | undefined;
  /** Button's look. Default `"ghost"`. */
  variant?: ButtonProps["variant"] | undefined;
  /** Button's icon sizes. Default the player's size. */
  size?: ButtonProps["size"] | undefined;
}

export type MediaDownloadProps = MediaDownloadOwnProps &
  Omit<PartProps<"a">, keyof MediaDownloadOwnProps | "aria-label">;

const linkSizes = { sm: "icon-sm", md: "icon", lg: "icon-lg" } as const;
const iconSizes = {
  sm: "[&_svg:not([class*='size-'])]:size-4",
  md: "[&_svg:not([class*='size-'])]:size-5",
  lg: "[&_svg:not([class*='size-'])]:size-6",
} as const;

/** A link to the file, in the size of the player's buttons. */
export const MediaDownload = forwardRef<HTMLAnchorElement, MediaDownloadProps>(
  function MediaDownload(
    {
      download = true,
      label = "Download",
      tooltip = true,
      variant = "ghost",
      size: givenSize,
      children,
      ...props
    },
    ref,
  ) {
    const { size, container } = useMediaPlayer();
    const link = usePart(
      "a",
      "media-download",
      cn(
        buttonVariants({ variant, size: givenSize ?? linkSizes[size] }),
        iconSizes[size],
        "group-data-native/media:invisible",
      ),
      { ...props, children: children ?? <DownloadIcon aria-hidden="true" /> },
      ref as ForwardedRef<HTMLElement>,
      { download: download === true ? "" : download || undefined, "aria-label": label },
    );
    return (
      <Tooltip disabled={!tooltip}>
        <TooltipTrigger render={link} />
        <TooltipContent container={container}>{label}</TooltipContent>
      </Tooltip>
    );
  },
);

/** How long after a key or a tap a change still counts as its work, in milliseconds. */
const ANSWERS = 400;
/** How long the sign stays before it fades, in milliseconds. */
const STAYS = 500;

interface Sign {
  icon: ReactNode;
  text?: string | undefined;
}

/** What changed between two states, as a sign. */
function signOf(
  before: MediaState,
  now: MediaState,
  locale: Intl.LocalesArgument,
): Sign | undefined {
  const jump = Math.round(now.time - before.time);
  if (before.muted !== now.muted || before.volume !== now.volume) {
    const silent = now.muted || now.volume === 0;
    return { icon: silent ? <VolumeXIcon /> : <Volume2Icon /> };
  }
  if (Math.abs(jump) >= 2)
    return {
      icon: jump < 0 ? <RewindIcon /> : <FastForwardIcon />,
      text: new Intl.NumberFormat(locale, { style: "unit", unit: "second" }).format(Math.abs(jump)),
    };
  if (before.rate !== now.rate) return { icon: <GaugeIcon />, text: speedText(now.rate, locale) };
  if (before.paused !== now.paused) return { icon: now.paused ? <PauseIcon /> : <PlayIcon /> };
  return undefined;
}

export type MediaFeedbackProps = Omit<PartProps<"div">, "children">;

/**
 * Shows for a moment, in the middle of the picture, what a key or a tap on it just did: the button that
 * would say so may be hidden with the bar.
 */
export const MediaFeedback = forwardRef<HTMLDivElement, MediaFeedbackProps>(
  function MediaFeedback(props, ref) {
    const { store, container, locale, surface } = useMediaPlayer();
    const [sign, setSign] = useState<Sign | null>(null);
    const [shows, setShows] = useState(false);

    useEffect(() => {
      const root = container.current;
      if (!root) return;
      let asked = Number.NEGATIVE_INFINITY;
      let before = store.getState();
      let timer: ReturnType<typeof setTimeout> | undefined;
      const isPicture = (target: EventTarget | null) =>
        target === root || (target instanceof Element && target.localName === "video");
      const onKey = (event: KeyboardEvent) => {
        // Space on a button and the arrows on a slider show their work there.
        if (event.key.length === 1 && (event.key !== " " || isPicture(event.target)))
          asked = Date.now();
      };
      const onTap = (event: Event) => {
        if (isPicture(event.target)) asked = Date.now();
      };
      const stop = store.subscribe(() => {
        const now = store.getState();
        const news = Date.now() - asked < ANSWERS && signOf(before, now, locale);
        before = now;
        if (!news) return;
        setSign(news);
        setShows(true);
        clearTimeout(timer);
        timer = setTimeout(() => setShows(false), STAYS);
      });
      // Before anybody else hears of it, as the change comes at once.
      root.addEventListener("keydown", onKey, true);
      root.addEventListener("click", onTap, true);
      root.addEventListener("pointerup", onTap, true);
      return () => {
        clearTimeout(timer);
        stop();
        root.removeEventListener("keydown", onKey, true);
        root.removeEventListener("click", onTap, true);
        root.removeEventListener("pointerup", onTap, true);
      };
    }, [store, container, locale]);

    const part = usePart(
      "div",
      "media-feedback",
      "pointer-events-none absolute inset-0 flex items-center justify-center",
      {
        ...props,
        children: sign && (
          <span
            data-slot="media-feedback-sign"
            data-shown={shows ? "" : undefined}
            className="dark flex size-20 scale-110 flex-col items-center justify-center gap-0.5 rounded-full bg-background/70 font-semibold text-foreground text-xs tabular-nums opacity-0 transition-[opacity,scale] duration-300 data-shown:scale-100 data-shown:opacity-100 data-shown:duration-75 motion-reduce:transition-none forced-colors:border forced-colors:bg-[Canvas] [&_svg]:size-7"
          >
            {sign.icon}
            {sign.text && <bdi>{sign.text}</bdi>}
          </span>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      // The control's own value says it.
      { "aria-hidden": true },
    );
    // Beside a sound there is no picture, and the buttons don't hide.
    return surface === "over-video" ? part : null;
  },
);
