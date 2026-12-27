"use client";

import { cn } from "cn";
import {
  AudioLinesIcon,
  MicIcon,
  MicOffIcon,
  MonitorUpIcon,
  MonitorXIcon,
  PhoneOffIcon,
  PinIcon,
  PinOffIcon,
  TriangleAlertIcon,
  VideoIcon,
  VideoOffIcon,
  Volume2Icon,
  WifiOffIcon,
} from "lucide-react";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useScrollState } from "../../hooks/use-scroll-state.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import {
  boxShapes,
  columnsFor,
  isSpeaking,
  nextSeats,
  type SeatOptions,
  screenKey,
} from "../../lib/call-grid-seats.js";
import { unwrapElement } from "../../lib/unwrap-element.js";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "./avatar.js";
import { Button } from "./button.js";
import { IconButton, type IconButtonProps } from "./icon-button.js";

/** A `MediaStream` from any calling library, or the library's own element that draws one. */
export type CallPicture = MediaStream | ReactElement;

/** One person in a call, as it is now. */
export interface CallPerson {
  id: string;
  name: string;
  /** The address of their picture, for when there is no camera. Without it, their initials. */
  avatar?: string | undefined;
  /** Their camera and their microphone. */
  stream?: CallPicture | null | undefined;
  /** Whether their microphone is off. It is only shown: what is heard is up to the stream. */
  muted?: boolean | undefined;
  /** Whether their camera is off. */
  cameraOff?: boolean | undefined;
  /** Whether they speak at this moment. */
  speaking?: boolean | undefined;
  /** The screen they share. */
  screen?: CallPicture | null | undefined;
  /** Default `"good"`, of which nothing is shown. */
  connection?: "good" | "poor" | "lost" | undefined;
  /** Whether it is the reader: their picture is mirrored, and their sound is never played. */
  self?: boolean | undefined;
  /** Whether the picture is mirrored. Default `self`. Turn it off for the camera on a phone's back. */
  mirrored?: boolean | undefined;
}

/** Every word the tiles write. */
export interface CallGridLabels {
  /** The reader's own name on their tile. */
  self: (name: string) => string;
  /** The name of a shared screen. */
  screen: (name: string, self: boolean) => string;
  /** What screen readers hear of a tile: who it is, and all that the signs on it say. */
  tile: (person: CallPerson) => string;
  poor: string;
  lost: string;
  /** The button that shows when the browser wants a press before it plays a sound. */
  hear: string;
  pin: (name: string) => string;
  unpin: (name: string) => string;
  /** The tile that stands for everybody who isn't shown. */
  more: (count: number) => string;
  /** Said aloud, each with all the names of about two seconds. */
  joined: (names: readonly string[]) => string;
  left: (names: readonly string[]) => string;
  sharing: (names: readonly string[]) => string;
  stoppedSharing: (names: readonly string[]) => string;
  /** Shown while there is nobody at all. */
  empty: string;
}

function listed(names: readonly string[]): string {
  const [first = "", second, third] = names;
  if (names.length > 3) return `${first}, ${second} and ${names.length - 2} others`;
  if (third !== undefined) return `${first}, ${second} and ${third}`;
  return second === undefined ? first : `${first} and ${second}`;
}

const ownName = (name: string) => `${name} (you)`;

const defaultLabels: CallGridLabels = {
  self: ownName,
  screen: (name, self) => (self ? "Your screen" : `${name}’s screen`),
  tile: (person) =>
    [
      person.self ? ownName(person.name) : person.name,
      person.muted && "muted",
      person.cameraOff && "camera off",
      isSpeaking(person) && "speaking",
      person.connection === "poor" && "poor connection",
      person.connection === "lost" && "connection lost",
    ]
      .filter(Boolean)
      .join(", "),
  poor: "Poor connection",
  lost: "Connection lost",
  hear: "Press to hear",
  pin: (name) => `Pin ${name}`,
  unpin: (name) => `Unpin ${name}`,
  more: (count) => (count === 1 ? "1 more person" : `${count} more people`),
  joined: (names) => `${listed(names)} joined.`,
  left: (names) => `${listed(names)} left.`,
  sharing: (names) => `${listed(names)} ${names.length > 1 ? "share" : "shares"} a screen.`,
  stoppedSharing: (names) => `${listed(names)} stopped sharing.`,
  empty: "Nobody is here yet",
};

const isStream = (picture: CallPicture | null | undefined): picture is MediaStream =>
  Boolean(picture) && !isValidElement(unwrapElement(picture));

const tracksOf = (stream: MediaStream | null) =>
  stream ? [...stream.getTracks()].map(({ kind, id }) => `${kind} ${id}`).join() : "";

/** What is in a stream now. Calling libraries often hand out an empty one and fill it later. */
function useTracks(stream: MediaStream | null): string {
  const subscribe = useCallback(
    (listener: () => void) => {
      stream?.addEventListener("addtrack", listener);
      stream?.addEventListener("removetrack", listener);
      return () => {
        stream?.removeEventListener("addtrack", listener);
        stream?.removeEventListener("removetrack", listener);
      };
    },
    [stream],
  );
  return useSyncExternalStore(
    subscribe,
    () => tracksOf(stream),
    () => "",
  );
}

/**
 * Gives an element its stream, and takes it away again. An element that is given a stream starts from
 * nothing, which is seen as a flicker, so one that has the same tracks already is left alone: also when
 * the page wraps them in a new MediaStream at every render.
 */
function useStream(
  element: RefObject<HTMLMediaElement | null>,
  stream: MediaStream,
  tracks: string,
): void {
  useEffect(() => {
    const media = element.current;
    const now = (media?.srcObject ?? null) as MediaStream | null;
    // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
    if (media && (!now || tracksOf(now) !== tracks)) media.srcObject = stream;
  }, [element, stream, tracks]);

  useEffect(() => {
    const media = element.current;
    return () => {
      // Or the browser goes on decoding a picture nobody sees.
      if (media) media.srcObject = null;
    };
  }, [element]);
}

const pictureClasses = "absolute inset-0 size-full";

interface PictureProps {
  picture: CallPicture;
  mirrored: boolean;
  /** Whether all of it has to be seen, as of a screen. A face may lose its edges. */
  whole: boolean;
}

function StreamPicture({ stream, mirrored, whole }: PictureProps & { stream: MediaStream }) {
  const video = useRef<HTMLVideoElement>(null);
  const tracks = useTracks(stream);
  useStream(video as RefObject<HTMLMediaElement | null>, stream, tracks);
  return (
    <video
      ref={video as RefObject<HTMLVideoElement>}
      data-slot="call-tile-picture"
      // Firefox stops at every video with Tab.
      tabIndex={-1}
      autoPlay
      playsInline
      // The sound has an element of its own, which goes on while this one comes and goes.
      muted
      className={cn(
        pictureClasses,
        whole ? "object-contain" : "object-cover",
        mirrored && "-scale-x-100",
        // Without a picture in the stream the element is a black box over the avatar.
        !tracks.includes("video") && "invisible",
      )}
    />
  );
}

function Picture(props: PictureProps) {
  const { picture, mirrored, whole } = props;
  if (isStream(picture)) return <StreamPicture {...props} stream={picture} />;
  return (
    <div
      data-slot="call-tile-picture"
      className={cn(
        pictureClasses,
        "*:size-full",
        whole ? "*:object-contain" : "*:object-cover",
        mirrored && "-scale-x-100",
      )}
    >
      {picture as ReactElement}
    </div>
  );
}

interface SoundProps {
  stream: MediaStream;
  device: string | undefined;
  onRefused: () => void;
}

function Sound({ stream, device, onRefused }: SoundProps) {
  const audio = useRef<HTMLAudioElement>(null);
  const tracks = useTracks(stream);
  useStream(audio as RefObject<HTMLMediaElement | null>, stream, tracks);
  const refused = useStableCallback(onRefused);

  useEffect(() => {
    if (!tracks.includes("audio")) return;
    audio.current?.play()?.catch((error: unknown) => {
      // Every other reason is a stream that was replaced meanwhile.
      if ((error as Error | null)?.name === "NotAllowedError") refused();
    });
  }, [tracks, refused]);

  const asked = useRef("");
  useEffect(() => {
    // The empty name is the computer's own choice, to go back to when `device` is taken away.
    const next = device ?? "";
    if (asked.current === next) return;
    asked.current = next;
    const element = audio.current as
      | (HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> })
      | null;
    // One that was pulled out in the meantime: the browser goes on with the one it has.
    element?.setSinkId?.(next).catch(() => {});
  }, [device]);

  return (
    // biome-ignore lint/a11y/useMediaCaption: people who talk to each other have no file of captions.
    <audio ref={audio as RefObject<HTMLAudioElement>} data-slot="call-sound" />
  );
}

interface SoundsProps {
  people: readonly CallPerson[];
  device?: string | undefined;
  /** The words of the button. */
  hear: string;
}

/** The sound of everybody but the reader, whether they are shown or not. */
function Sounds({ people, device, hear }: SoundsProps) {
  const box = useRef<HTMLDivElement>(null);
  const [refused, setRefused] = useState(false);
  const streams = people.flatMap(({ self, id, stream, screen }) =>
    self
      ? []
      : [
          { key: id, stream },
          { key: screenKey(id), stream: screen },
        ].flatMap(({ key, stream }) => (isStream(stream) ? [{ key, stream }] : [])),
  );

  function play() {
    const all = [...(box.current?.querySelectorAll("audio") ?? [])].map((audio) =>
      // One without a sound in it never begins, and would keep the button waiting.
      tracksOf(audio.srcObject as MediaStream | null).includes("audio") ? audio.play() : undefined,
    );
    Promise.all(all).then(
      () => {
        // The button goes, and the focus would be lost with it.
        if (box.current?.contains(document.activeElement)) {
          box.current.parentElement?.focus({ preventScroll: true });
        }
        setRefused(false);
      },
      () => {},
    );
  }

  return (
    <div ref={box as RefObject<HTMLDivElement>} data-slot="call-sounds">
      {streams.map(({ key, stream }) => (
        <Sound key={key} stream={stream} device={device} onRefused={() => setRefused(true)} />
      ))}
      {refused && streams.length > 0 && (
        <Button
          size="sm"
          className="absolute inset-x-0 top-3 z-1 mx-auto w-fit max-w-[calc(100%-1.5rem)] shadow-lg"
          onClick={play}
        >
          <Volume2Icon aria-hidden="true" />
          {hear}
        </Button>
      )}
    </div>
  );
}

/** What can take the focus when a button in it goes. */
const landingClasses =
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background";

/** The dark tokens in light mode too: a face on a camera has no light mode. */
const tileSurface =
  "dark relative isolate overflow-hidden rounded-(--glowyx-call-grid-radius,var(--glowyx-radius-media,--theme(--radius-xl))) bg-muted text-foreground forced-colors:border";

const chipClasses =
  "flex min-w-0 max-w-full items-center gap-1.5 rounded-full bg-background/75 px-2 py-1 font-medium text-xs leading-4 [&_svg]:size-3.5 [&_svg]:shrink-0 forced-colors:border forced-colors:bg-[Canvas]";

/** In a low tile it stands above the name, or that would cover it. */
const avatarClasses = {
  room: "flex [@container_call-tile_(max-height:9rem)]:pb-7",
  size: "size-[clamp(1.75rem,45cqmin,8rem)] text-[length:clamp(0.625rem,16cqmin,2.75rem)] [@container_call-tile_(max-height:9rem)]:size-[clamp(1.5rem,36cqmin,3rem)] [@container_call-tile_(max-height:9rem)]:text-[length:clamp(0.625rem,13cqmin,1rem)]",
};

/**
 * Makes its parent 16:9 when that has no height, and does nothing in one that has. `aspect-ratio` on
 * the parent itself would turn a given height into a width, and push a column of the page apart.
 */
const shape = (
  <span
    data-slot="call-shape"
    aria-hidden="true"
    className="block aspect-video max-h-full w-0 min-w-full"
  />
);

/**
 * All the rest is taken out of the flow and has no width to offer. This asks for some, for a parent
 * that is as wide as its content, and gives all of it up in one that is narrower.
 */
const breadth = {
  grid: (
    <span
      data-slot="call-breadth"
      aria-hidden="true"
      className="grid h-0 grid-cols-[minmax(0,48rem)]"
    />
  ),
  tile: (
    <span
      data-slot="call-breadth"
      aria-hidden="true"
      className="grid h-0 grid-cols-[minmax(0,20rem)]"
    />
  ),
};

function Face({ person, className }: { person: CallPerson; className?: string }) {
  return (
    <Avatar className={cn("bg-muted", className)}>
      <AvatarImage src={person.avatar} alt="" />
      <AvatarFallback className="bg-foreground/15 text-foreground">
        {initialsOf(person.name)}
      </AvatarFallback>
    </Avatar>
  );
}

export interface CallTileOwnProps {
  /** Who it is, and how they are. */
  person: CallPerson;
  /** Draws the screen they share in place of their camera. Default `false`. */
  screen?: boolean | undefined;
  /** Whether the tile is pinned. The button for it shows with `onPinnedChange`. Default `false`. */
  pinned?: boolean | undefined;
  /** Called when the button is pressed. Without it there is none. */
  onPinnedChange?: ((pinned: boolean) => void) | undefined;
  /**
   * Leaves the sound to somebody else: to CallGrid, or to your calling library. Without it a tile plays
   * the sound of what it draws. Default `false`.
   */
  silent?: boolean | undefined;
  /** Your words in place of the English ones. */
  labels?: Partial<CallGridLabels> | undefined;
  /** Buttons for the corner, such as a menu. They show with the pointer on the tile, or the focus in it. */
  children?: ReactNode | undefined;
}

export type CallTileProps = CallTileOwnProps & Omit<PartProps<"div">, keyof CallTileOwnProps>;

/**
 * One person in a call: their camera, or their picture without one, with their name and how they are.
 * It fills a box that has a height, and is 16:9 in one that has none.
 */
export const CallTile = forwardRef<HTMLDivElement, CallTileProps>(function CallTile(
  {
    person,
    screen = false,
    pinned = false,
    onPinnedChange,
    silent = false,
    labels: givenLabels,
    children,
    ...props
  },
  ref,
) {
  const id = useId();
  const labels = { ...defaultLabels, ...givenLabels };
  const { name, self = false, muted, cameraOff, connection = "good" } = person;
  const speaking = !screen && isSpeaking(person);
  const lost = connection === "lost";
  const shownName = screen ? labels.screen(name, self) : self ? labels.self(name) : name;
  const picture = screen ? person.screen : cameraOff ? null : person.stream;
  const Sign = screen ? MonitorUpIcon : muted ? MicOffIcon : speaking ? AudioLinesIcon : MicIcon;
  const Trouble = lost ? WifiOffIcon : TriangleAlertIcon;

  return usePart(
    "div",
    "call-tile",
    cn(tileSurface, landingClasses, "group/call-tile size-full", screen && "bg-black"),
    {
      role: "group",
      "aria-labelledby": `${id}-label`,
      ...(!silent && { tabIndex: -1 }),
      ...props,
      children: (
        <>
          <span id={`${id}-label`} data-slot="call-tile-label" className="sr-only">
            {screen ? shownName : labels.tile(person)}
          </span>
          {shape}
          {breadth.tile}
          <div
            data-slot="call-tile-content"
            className="absolute inset-0 [container:call-tile/size]"
          >
            <div
              data-slot="call-tile-stage"
              aria-hidden="true"
              className={cn(
                "absolute inset-0 flex items-center justify-center transition-opacity duration-150 motion-reduce:transition-none",
                lost && "opacity-40 grayscale",
              )}
            >
              {/* It stays behind the camera, whose first picture takes a moment. */}
              {!screen && (
                <span data-slot="call-tile-avatar" className={avatarClasses.room}>
                  <Face person={person} className={avatarClasses.size} />
                </span>
              )}
              {picture && (
                <Picture
                  picture={picture}
                  mirrored={!screen && (person.mirrored ?? self)}
                  whole={screen}
                />
              )}
            </div>
            <span
              data-slot="call-tile-ring"
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-0 rounded-(--glowyx-call-grid-radius,var(--glowyx-radius-media,--theme(--radius-xl))) border-[3px] border-success transition-opacity duration-150 motion-reduce:transition-none forced-colors:border-[Highlight]",
                !speaking && "opacity-0",
              )}
            />
            {connection !== "good" && !screen && (
              <span
                data-slot="call-tile-connection"
                aria-hidden="true"
                className={cn(
                  chipClasses,
                  "absolute start-2 top-2 max-w-[calc(100%-1rem)] @max-[12rem]/call-tile:p-1 @max-[7rem]/call-tile:start-1 @max-[7rem]/call-tile:top-1",
                )}
              >
                <Trouble
                  data-slot="call-tile-connection-icon"
                  className={cn(
                    "forced-colors:text-[CanvasText]",
                    lost ? "text-destructive" : "text-warning",
                  )}
                />
                <span
                  data-slot="call-tile-connection-text"
                  className="truncate @max-[12rem]/call-tile:hidden"
                >
                  {lost ? labels.lost : labels.poor}
                </span>
              </span>
            )}
            <span
              data-slot="call-tile-name"
              aria-hidden="true"
              className={cn(
                chipClasses,
                "absolute start-2 bottom-2 w-fit max-w-[calc(100%-1rem)] @max-[7rem]/call-tile:start-1 @max-[7rem]/call-tile:bottom-1 @max-[7rem]/call-tile:max-w-[calc(100%-0.5rem)] @max-[7rem]/call-tile:px-1.5 @max-[7rem]/call-tile:py-0.5",
              )}
            >
              <Sign
                data-slot="call-tile-name-icon"
                className={cn(speaking && "text-success forced-colors:text-[CanvasText]")}
              />
              <span data-slot="call-tile-name-text" dir="auto" className="truncate">
                {shownName}
              </span>
            </span>
            {(onPinnedChange || children) && (
              <div
                data-slot="call-tile-actions"
                className={cn(
                  "absolute end-2 top-2 flex items-center gap-1 rounded-full bg-background/75 transition-opacity duration-150 motion-reduce:transition-none forced-colors:bg-[Canvas]",
                  // On a phone they always show, and at full size would hide the face on a small tile.
                  "@max-[7rem]/call-tile:end-1 @max-[7rem]/call-tile:top-1 @max-[7rem]/call-tile:gap-0.5 @max-[7rem]/call-tile:[&_button]:size-6 @max-[7rem]/call-tile:[&_svg]:size-3.5",
                  !pinned &&
                    "opacity-0 focus-within:opacity-100 has-data-popup-open:opacity-100 group-hover/call-tile:opacity-100 [@media(hover:none)]:opacity-100",
                )}
              >
                {onPinnedChange && (
                  <IconButton
                    size="sm"
                    label={pinned ? labels.unpin(shownName) : labels.pin(shownName)}
                    onClick={() => onPinnedChange(!pinned)}
                  >
                    {pinned ? <PinOffIcon /> : <PinIcon />}
                  </IconButton>
                )}
                {children}
              </div>
            )}
          </div>
          {/* Only what it draws: a second tile with their screen would play the same sound twice. */}
          {!silent && (
            <Sounds
              people={[{ ...person, [screen ? "stream" : "screen"]: null }]}
              hear={labels.hear}
            />
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "data-speaking": speaking ? "" : undefined,
      "data-connection": connection,
      "data-screen": screen ? "" : undefined,
    },
  );
});

/** Says who came, who went and who shows a screen, gathered so that a full room isn't a roll call. */
function useNews(people: readonly CallPerson[], labels: CallGridLabels): ReactNode {
  const { announce, region } = useAnnounce({ delay: 0 });
  const facts = () =>
    new Map(
      people.flatMap(({ id, name, screen, self }) =>
        // What one does oneself is no news.
        self ? [] : [[id, { name, sharing: Boolean(screen) }] as const],
      ),
    );
  const told = useRef<ReturnType<typeof facts> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const tell = useStableCallback(() => {
    timer.current = undefined;
    const before = told.current ?? new Map();
    const now = facts();
    told.current = now;
    const names = (from: typeof now, which: (id: string) => boolean) =>
      [...from].filter(([id]) => which(id)).map(([, { name }]) => name);
    const news = [
      { names: names(now, (id) => !before.has(id)), say: labels.joined },
      { names: names(before, (id) => !now.has(id)), say: labels.left },
      {
        names: names(now, (id) => Boolean(now.get(id)?.sharing && !before.get(id)?.sharing)),
        say: labels.sharing,
      },
      {
        names: names(now, (id) => Boolean(before.get(id)?.sharing && !now.get(id)?.sharing)),
        say: labels.stoppedSharing,
      },
    ].filter(({ names }) => names.length > 0);
    if (news.length > 0) announce(news.map(({ names, say }) => say(names)).join(" "));
  });

  const key = JSON.stringify([...facts()].map(([id, { sharing }]) => [id, sharing]));
  // biome-ignore lint/correctness/useExhaustiveDependencies: the key says when there may be news.
  useEffect(() => {
    // Whoever is there at the beginning is in the list.
    if (!told.current) told.current = facts();
    else timer.current ??= setTimeout(tell, 2000);
    // eslint-disable-next-line -- what it depends on is chosen on purpose
  }, [key, tell]);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      timer.current = undefined;
    },
    [],
  );
  return region;
}

/** Lets the tiles glide to their new places after a change, and not after the window's. */
function useGlide(list: RefObject<HTMLElement | null>, arrangement: string): void {
  const still = useReducedMotion();
  const last = useRef<{ room: string; places: Map<Element, DOMRect> } | null>(null);
  // It runs for each new arrangement: that is what moves the tiles.
  useIsomorphicLayoutEffect(() => {
    if (!list.current) return;
    const { clientWidth, clientHeight, scrollLeft } = list.current;
    const room = `${clientWidth} ${clientHeight} ${scrollLeft}`;
    const places = new Map(
      [...list.current.children].map((tile) => {
        const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = tile as HTMLElement;
        return [tile, new DOMRect(offsetLeft, offsetTop, offsetWidth, offsetHeight)] as const;
      }),
    );
    const before = last.current;
    last.current = { room, places };
    if (still || before?.room !== room) return;
    for (const [tile, to] of places) {
      const from = before.places.get(tile);
      const start = from
        ? {
            transformOrigin: "0 0",
            transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.width / to.width}, ${from.height / to.height})`,
          }
        : { opacity: 0 };
      const end = from ? { transformOrigin: "0 0", transform: "none" } : { opacity: 1 };
      if (
        from &&
        `${from.x} ${from.y} ${from.width} ${from.height}` ===
          `${to.x} ${to.y} ${to.width} ${to.height}`
      )
        continue;
      tile.animate?.([start, end], { duration: 200, easing: "cubic-bezier(0.2, 0, 0, 1)" });
    }
  }, [arrangement, list, still]);
}

type Shape = keyof typeof boxShapes;

/** At most so many small tiles beside each other under the large one. */
const smallPerRow: Record<Shape, number> = { tall: 3, square: 4, wide: 6, long: 9 };

/**
 * How the tiles stand in a box of each shape. All of it is in the page at once, and a container query
 * picks what fits, so nothing is measured, and a server draws it right.
 */
function arrange(count: number, stage: boolean): CSSProperties {
  const small = stage ? count - 1 : count;
  return Object.fromEntries(
    (Object.keys(boxShapes) as Shape[]).flatMap((shape) => {
      const fits = stage
        ? Math.ceil(small / Math.max(1, Math.ceil(small / smallPerRow[shape])))
        : columnsFor(small, boxShapes[shape]);
      const columns = Math.max(1, fits);
      const rows = Math.ceil(small / columns);
      const name = `--glowyx-call-grid-${shape}`;
      const height = rows === 1 ? 22 : Math.min(17, 45 / Math.max(1, rows));
      return [
        [`${name}-columns`, columns],
        [`${name}-rows`, rows],
        ...(stage ? [[`${name}-height`, `${height}%`]] : []),
      ];
    }),
  );
}

const shapeClasses = [
  "[--glowyx-call-grid-columns:var(--glowyx-call-grid-wide-columns)] [--glowyx-call-grid-height:var(--glowyx-call-grid-wide-height)] [--glowyx-call-grid-rows:var(--glowyx-call-grid-wide-rows)]",
  "[@container_call-grid_(max-aspect-ratio:4/5)]:[--glowyx-call-grid-columns:var(--glowyx-call-grid-tall-columns)] [@container_call-grid_(max-aspect-ratio:4/5)]:[--glowyx-call-grid-height:var(--glowyx-call-grid-tall-height)] [@container_call-grid_(max-aspect-ratio:4/5)]:[--glowyx-call-grid-rows:var(--glowyx-call-grid-tall-rows)]",
  "[@container_call-grid_(min-aspect-ratio:4/5)_and_(max-aspect-ratio:5/4)]:[--glowyx-call-grid-columns:var(--glowyx-call-grid-square-columns)] [@container_call-grid_(min-aspect-ratio:4/5)_and_(max-aspect-ratio:5/4)]:[--glowyx-call-grid-height:var(--glowyx-call-grid-square-height)] [@container_call-grid_(min-aspect-ratio:4/5)_and_(max-aspect-ratio:5/4)]:[--glowyx-call-grid-rows:var(--glowyx-call-grid-square-rows)]",
  "[@container_call-grid_(min-aspect-ratio:21/10)]:[--glowyx-call-grid-columns:var(--glowyx-call-grid-long-columns)] [@container_call-grid_(min-aspect-ratio:21/10)]:[--glowyx-call-grid-height:var(--glowyx-call-grid-long-height)] [@container_call-grid_(min-aspect-ratio:21/10)]:[--glowyx-call-grid-rows:var(--glowyx-call-grid-long-rows)]",
].join(" ");

/** A tenth of a pixel less than its share, or a browser that rounds up breaks the row too early. */
const itemClasses = {
  even: "h-[calc((100%-(var(--glowyx-call-grid-rows)-1)*0.5rem)/var(--glowyx-call-grid-rows)-0.1px)] w-[calc((100%-(var(--glowyx-call-grid-columns)-1)*0.5rem)/var(--glowyx-call-grid-columns)-0.1px)]",
  large:
    "order-first h-[calc(100%-var(--glowyx-call-grid-rows)*(var(--glowyx-call-grid-height)+0.5rem)-0.1px)] w-full",
  small:
    "aspect-video h-(--glowyx-call-grid-height) max-w-[calc((100%-(var(--glowyx-call-grid-columns)-1)*0.5rem)/var(--glowyx-call-grid-columns)-0.1px)]",
  strip: "aspect-video w-(--glowyx-call-grid-strip,10rem) shrink-0",
} as const;

export interface CallGridOwnProps {
  /** Everybody in the call, the reader among them. New ones come last, however the list is sorted. */
  people: readonly CallPerson[];
  /**
   * `"grid"` shows all alike, `"speaker"` the one who speaks large and the others under them, `"strip"`
   * one row, for beside a document. A shared or pinned tile is large in the first two. Default `"grid"`.
   */
  layout?: SeatOptions["layout"] | undefined;
  /** The id of the person who is pinned, or `null`. For the screen of `ada`, `"ada:screen"`. */
  pinned?: string | null | undefined;
  /** Who is pinned at the beginning. Default `null`. */
  defaultPinned?: string | null | undefined;
  /** Called when somebody is pinned or let go. */
  onPinnedChange?: ((pinned: string | null) => void) | undefined;
  /** Whether each tile has a button to pin it. A strip has none. Default `true`. */
  showPinButton?: boolean | undefined;
  /** At most so many tiles. Whoever is left is a count on the last one. Default `9`. */
  max?: number | undefined;
  /** Makes the tile with the count a button, for a list of everybody. */
  onMoreClick?: (() => void) | undefined;
  /**
   * Draws a tile. Hand the props on to a CallTile, with a menu as its child:
   * `(person, tile) => <CallTile {...tile}>…</CallTile>`.
   */
  renderTile?: ((person: CallPerson, tile: CallTileOwnProps) => ReactNode) | undefined;
  /** Plays no sound, for a calling library that does it. Default `false`. */
  silent?: boolean | undefined;
  /** The `deviceId` of the loudspeaker. Default the computer's own choice. */
  outputDevice?: string | undefined;
  /** What the list of people is called. Default `"People in the call"`. */
  label?: string | undefined;
  /** Your words in place of the English ones. */
  labels?: Partial<CallGridLabels> | undefined;
}

export type CallGridProps = CallGridOwnProps &
  Omit<PartProps<"div">, keyof CallGridOwnProps | "children">;

/**
 * The people in a video call. Everybody keeps their tile while others speak, and whoever isn't shown is
 * still heard. It takes streams from any calling library and opens no connection. Without a height of
 * its own it is 16:9.
 */
export const CallGrid = forwardRef<HTMLDivElement, CallGridProps>(function CallGrid(
  {
    people,
    layout = "grid",
    pinned: givenPinned,
    defaultPinned = null,
    onPinnedChange,
    showPinButton = true,
    max = 9,
    onMoreClick,
    renderTile = (_, tile) => <CallTile {...tile} />,
    silent = false,
    outputDevice,
    label = "People in the call",
    labels: givenLabels,
    ...props
  },
  ref,
) {
  const labels = { ...defaultLabels, ...givenLabels };
  const [pinned, setPinned] = useControllableState<string | null>({
    value: givenPinned,
    defaultValue: defaultPinned,
    onValueChange: onPinnedChange,
    name: "pinned",
  });

  // Who sits where depends on who sat where, so it is worked out from the last render's.
  const options: SeatOptions = { layout, pinned, max };
  const [held, setHeld] = useState(() => nextSeats(null, people, options));
  const seating = nextSeats(held, people, options);
  if (seating !== held) setHeld(seating);
  const { seats, screens, large, hidden } = seating;

  const byId = new Map(people.map((person) => [person.id, person]));
  const tiles = [
    ...screens.map((key) => ({ key, screen: true, id: key.slice(0, -screenKey("").length) })),
    ...seats.map((id) => ({ key: id, screen: false, id })),
  ].flatMap(({ key, screen, id }) => {
    const person = byId.get(id);
    return person ? [{ key, screen, person }] : [];
  });
  const count = tiles.length + (hidden > 0 ? 1 : 0);
  const strip = layout === "strip";
  const stage = large !== null;
  const itemClass = (key: string | null) =>
    itemClasses[strip ? "strip" : !stage ? "even" : key === large ? "large" : "small"];

  const list = useRef<HTMLUListElement>(null);
  const { overflowing } = useScrollState({ target: list, axis: "x" });
  useGlide(list, JSON.stringify([layout, large, tiles.map(({ key }) => key), hidden > 0]));
  const news = useNews(people, labels);

  const unseen = hidden > 0 ? people.filter(({ id }) => !seats.includes(id)) : [];
  const more = (
    <>
      <span data-slot="call-grid-more-label" className="sr-only">
        {labels.more(hidden)}
      </span>
      <span
        data-slot="call-grid-more-people"
        aria-hidden="true"
        className="absolute inset-0 flex flex-col items-center justify-center gap-2 [container:call-tile/size]"
      >
        <AvatarGroup className="@max-[10rem]/call-tile:hidden [&>*]:ring-muted">
          {unseen.slice(0, 3).map((person) => (
            <Face key={person.id} person={person} />
          ))}
        </AvatarGroup>
        <span
          data-slot="call-grid-more-count"
          dir="ltr"
          className="font-medium text-sm tabular-nums"
        >
          +{hidden}
        </span>
      </span>
    </>
  );
  const moreClasses = cn(tileSurface, "block size-full");

  return usePart(
    "div",
    "call-grid",
    cn(
      "relative w-full min-w-0 rounded-(--glowyx-call-grid-radius,var(--glowyx-radius-media,--theme(--radius-xl)))",
      landingClasses,
      // The clip is for the shape, which may be higher than a box whose class says otherwise.
      !strip && "h-full min-h-80 overflow-clip",
    ),
    {
      tabIndex: -1,
      ...props,
      children: (
        <>
          {!strip && shape}
          {breadth.grid}
          <div
            data-slot="call-grid-room"
            className={strip ? "contents" : "absolute inset-0 [container:call-grid/size]"}
          >
            <ul
              ref={list as RefObject<HTMLUListElement>}
              data-slot="call-grid-list"
              // Safari doesn't take a list without bullets for one.
              // biome-ignore lint/a11y/noRedundantRoles: see above.
              role="list"
              aria-label={label}
              {...(strip && overflowing && { tabIndex: 0 })}
              style={strip ? undefined : arrange(count, stage)}
              className={cn(
                "m-0 flex list-none gap-2 rounded-(--glowyx-call-grid-radius,var(--glowyx-radius-media,--theme(--radius-xl))) p-0",
                landingClasses,
                strip
                  ? "relative w-0 min-w-full justify-center-safe overflow-x-auto"
                  : ["absolute inset-0 flex-wrap content-center justify-center", shapeClasses],
              )}
            >
              {tiles.map(({ key, screen, person }) => (
                <li
                  key={key}
                  data-slot="call-grid-item"
                  data-large={key === large ? "" : undefined}
                  className={itemClass(key)}
                >
                  {renderTile(person, {
                    person,
                    screen,
                    labels: givenLabels,
                    silent: true,
                    pinned: key === pinned,
                    onPinnedChange:
                      showPinButton && !strip && tiles.length > 1
                        ? (on) => setPinned(on ? key : null)
                        : undefined,
                  })}
                </li>
              ))}
              {hidden > 0 && (
                <li key=" more" data-slot="call-grid-item" className={itemClass(null)}>
                  {onMoreClick ? (
                    <button
                      type="button"
                      data-slot="call-grid-more"
                      className={cn(
                        moreClasses,
                        landingClasses,
                        "w-full cursor-(--glowyx-cursor-action,pointer) border-0 p-0 font-[inherit] hover:bg-secondary",
                      )}
                      onClick={onMoreClick}
                    >
                      {more}
                    </button>
                  ) : (
                    <div data-slot="call-grid-more" className={moreClasses}>
                      {more}
                    </div>
                  )}
                </li>
              )}
              {count === 0 && (
                <li
                  key=" empty"
                  data-slot="call-grid-empty"
                  className={cn(
                    tileSurface,
                    "flex items-center justify-center p-4 text-center text-muted-foreground text-sm",
                    strip ? itemClasses.strip : "size-full",
                  )}
                >
                  {labels.empty}
                </li>
              )}
            </ul>
          </div>
          {!silent && <Sounds people={people} device={outputDevice} hear={labels.hear} />}
          {news}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-layout": layout },
  );
});

/** The words of CallControls. A button is named by what a press on it does. */
export interface CallControlsLabels {
  group: string;
  microphoneOn: string;
  microphoneOff: string;
  cameraOn: string;
  cameraOff: string;
  screenOn: string;
  screenOff: string;
  hangUp: string;
}

const defaultControlsLabels: CallControlsLabels = {
  group: "Call controls",
  microphoneOn: "Turn microphone on",
  microphoneOff: "Turn microphone off",
  cameraOn: "Turn camera on",
  cameraOff: "Turn camera off",
  screenOn: "Share your screen",
  screenOff: "Stop sharing your screen",
  hangUp: "Hang up",
};

/** While a promise is on its way the button waits and shows it. */
// biome-ignore lint/suspicious/noConfusingVoidType: a function without a return has to fit too.
type Answer = void | PromiseLike<unknown>;

const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | null | undefined)?.then === "function";

/** Runs what may take time. What it rejects with goes on to the page, as if nobody stood between. */
function useWaiting(): [waiting: boolean, run: (result: unknown, done?: () => void) => void] {
  const [waiting, setWaiting] = useState(false);
  return [
    waiting,
    (result, done) => {
      if (!isPromise(result)) {
        done?.();
        return;
      }
      setWaiting(true);
      Promise.resolve(result)
        .then(done)
        .finally(() => setWaiting(false));
    },
  ];
}

interface ControlProps
  extends Pick<IconButtonProps, "size" | "disabled" | "variant" | "className"> {
  slot: string;
  on: boolean | undefined;
  defaultOn: boolean;
  onChange: (on: boolean) => Answer;
  /** What a press does while it is on, and while it is off. */
  names: readonly [string, string];
  icons: readonly [ReactElement, ReactElement];
  /** How the button looks when it is not as usual: a microphone that is off, a screen that is on. */
  unusual: { when: boolean } & Pick<IconButtonProps, "variant" | "className">;
}

function Control({
  slot,
  on: givenOn,
  defaultOn,
  onChange,
  names,
  icons,
  unusual: { when, ...look },
  ...button
}: ControlProps) {
  const [ownOn, setOwnOn] = useState(defaultOn);
  const [waiting, wait] = useWaiting();
  const on = givenOn ?? ownOn;
  return (
    <IconButton
      data-slot={slot}
      data-on={on ? "" : undefined}
      variant="secondary"
      {...button}
      {...(on === when && look)}
      label={names[on ? 0 : 1]}
      loading={waiting}
      onClick={() => wait(onChange(!on), () => setOwnOn(!on))}
    >
      {icons[on ? 0 : 1]}
    </IconButton>
  );
}

export interface CallControlsOwnProps {
  /** Whether the microphone is on. */
  microphone?: boolean | undefined;
  /** Whether it is on at the beginning. Default `true`. */
  defaultMicrophone?: boolean | undefined;
  /** Called with what is wanted. Without it there is no button. Return a promise if it takes time. */
  onMicrophoneChange?: ((on: boolean) => Answer) | undefined;
  /** Whether the camera is on. */
  camera?: boolean | undefined;
  /** Whether it is on at the beginning. Default `true`. */
  defaultCamera?: boolean | undefined;
  /** As `onMicrophoneChange`. */
  onCameraChange?: ((on: boolean) => Answer) | undefined;
  /** Whether the reader shares their screen. */
  screen?: boolean | undefined;
  /** Whether they do at the beginning. Default `false`. */
  defaultScreen?: boolean | undefined;
  /** As `onMicrophoneChange`. Leave it out on phones, which can't share a screen. */
  onScreenChange?: ((on: boolean) => Answer) | undefined;
  /** Ends the call. Without it there is no button. Return a promise if it takes time. */
  onHangUp?: (() => Answer) | undefined;
  /** Buttons of your own, before the one that hangs up. */
  more?: ReactNode | undefined;
  /** Takes the microphone, the camera and the screen out of use, not the end. Default `false`. */
  disabled?: boolean | undefined;
  /** The buttons are 32, 40 or 44px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Your words in place of the English ones. */
  labels?: Partial<CallControlsLabels> | undefined;
}

export type CallControlsProps = CallControlsOwnProps &
  Omit<PartProps<"div">, keyof CallControlsOwnProps | "children">;

/** Off has to be seen from the other end of the room, and mustn't look like hanging up. */
const offLook = {
  when: false,
  className: "bg-foreground text-background hover:bg-foreground/85",
} as const;
const sharingLook = { when: true, variant: "default" } as const;

/** The buttons of a call: microphone, camera, screen, yours, and hanging up. */
export const CallControls = forwardRef<HTMLDivElement, CallControlsProps>(function CallControls(
  {
    microphone,
    defaultMicrophone = true,
    onMicrophoneChange,
    camera,
    defaultCamera = true,
    onCameraChange,
    screen,
    defaultScreen = false,
    onScreenChange,
    onHangUp,
    more,
    disabled = false,
    size = "md",
    labels: givenLabels,
    ...props
  },
  ref,
) {
  const labels = { ...defaultControlsLabels, ...givenLabels };
  const [leaving, wait] = useWaiting();
  return usePart(
    "div",
    "call-controls",
    "flex w-fit max-w-full flex-wrap items-center justify-center gap-2 rounded-[2rem] border border-border bg-popover p-2 text-popover-foreground shadow-lg",
    {
      role: "group",
      "aria-label": labels.group,
      ...props,
      children: (
        <>
          {onMicrophoneChange && (
            <Control
              slot="call-controls-microphone"
              on={microphone}
              defaultOn={defaultMicrophone}
              onChange={onMicrophoneChange}
              names={[labels.microphoneOff, labels.microphoneOn]}
              icons={[<MicIcon key="on" />, <MicOffIcon key="off" />]}
              unusual={offLook}
              {...{ size, disabled }}
            />
          )}
          {onCameraChange && (
            <Control
              slot="call-controls-camera"
              on={camera}
              defaultOn={defaultCamera}
              onChange={onCameraChange}
              names={[labels.cameraOff, labels.cameraOn]}
              icons={[<VideoIcon key="on" />, <VideoOffIcon key="off" />]}
              unusual={offLook}
              {...{ size, disabled }}
            />
          )}
          {onScreenChange && (
            <Control
              slot="call-controls-screen"
              on={screen}
              defaultOn={defaultScreen}
              onChange={onScreenChange}
              names={[labels.screenOff, labels.screenOn]}
              icons={[<MonitorXIcon key="on" />, <MonitorUpIcon key="off" />]}
              unusual={sharingLook}
              {...{ size, disabled }}
            />
          )}
          {more}
          {onHangUp && (
            <IconButton
              data-slot="call-controls-hang-up"
              variant="destructive"
              size={size}
              label={labels.hangUp}
              loading={leaving}
              onClick={() => wait(onHangUp())}
            >
              <PhoneOffIcon />
            </IconButton>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-size": size },
  );
});
