"use client";

import { cn } from "cn";
import {
  Children,
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useElementSize } from "../../hooks/use-element-size.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  frameOf,
  joinPins,
  type LocatorMapSource,
  type NameSide,
  placeNames,
} from "../../lib/locator-map-places.js";
import { typeOf, unwrapElement } from "../../lib/unwrap-element.js";
import { Image } from "./image.js";
import {
  PanZoom,
  type PanZoomActions,
  PanZoomContent,
  PanZoomControls,
  type PanZoomLabels,
} from "./pan-zoom.js";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "./popover.js";

export type {
  LocatorMapBounds,
  LocatorMapDrawing,
  LocatorMapPicture,
  LocatorMapSource,
} from "../../lib/locator-map-places.js";

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();

function warnOnce(message: string): void {
  try {
    if (warned.has(message) || process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  warned.add(message);
  console.warn(`Glowyx UI: ${message}`);
}

export interface LocatorMapLabels {
  /** The name of what can be moved, from the map's own. Default "Our offices, map". */
  map: (label: string) => string;
  /** The name of the list. Default "Our offices, list". */
  list: (label: string) => string;
  /** The name of pins that stand as one, before those of its places. Default "3 places". */
  joined: (count: number) => string;
  /** For a place that isn't on the map. Default "Not on this map". */
  outside: string;
  /** The words of the zoom, with `interactive`: those of Pan Zoom. */
  zoom?: Partial<PanZoomLabels> | undefined;
}

const english: LocatorMapLabels = {
  map: (label) => `${label}, map`,
  list: (label) => `${label}, list`,
  joined: (count) => `${count} places`,
  outside: "Not on this map",
};

export type LocatorMapPinVariant = "pin" | "dot" | "number" | "label";

export interface LocatorMapPinOwnProps {
  /** Which place it is. */
  value: string;
  latitude: number;
  longitude: number;
  /** Its name, such as "Lisbon". */
  title: string;
  /** What it is, in a few words: "Head office". */
  description?: string | undefined;
  /**
   * A pin, a dot, a disc with its number in the list, or a dot with the name beside it. Default `"number"` for a map
   * with a list of its own, and else `"pin"`.
   */
  variant?: LocatorMapPinVariant | undefined;
  /** Its note, in the list and on a press: the address, the opening hours, a link to directions. */
  children?: ReactNode | undefined;
}

export type LocatorMapPinProps = LocatorMapPinOwnProps &
  Omit<ComponentPropsWithoutRef<"button">, keyof LocatorMapPinOwnProps>;

/** A place as the map, the list and the notes know it. */
interface Place extends Pick<LocatorMapPinOwnProps, "value" | "title" | "description"> {
  latitude: number;
  longitude: number;
  note: ReactNode;
  variant: LocatorMapPinVariant;
  /** From 1 on, in the order given. */
  number: number;
  isOutside: boolean;
}

interface MapValue {
  label: string;
  words: LocatorMapLabels;
  places: readonly Place[];
  value: string | null;
  /** From a row, which brings the pin into view. */
  choose: (value: string, fromRow?: boolean) => void;
  /** Called by a list of the page's own as long as it is there. */
  addList: () => () => void;
}

const MapContext = createContext<MapValue | null>(null);

function useMap(part: string): MapValue {
  const map = useContext(MapContext);
  if (!map) throw new Error(`Glowyx UI: ${part} must be inside a LocatorMap.`);
  return map;
}

/** "3, Lisbon, Head office". The number is said where it shows. */
const nameOf = ({ number, title, description, variant }: Place) =>
  [variant === "number" && number, title, description].filter(Boolean).join(", ");

type PinElement = ReactElement<LocatorMapPinProps>;

/** The pins among the children, also those in a fragment, and what else there is. */
function sortChildren(children: ReactNode): { pins: PinElement[]; others: ReactNode[] } {
  const pins: PinElement[] = [];
  const others: ReactNode[] = [];
  for (const child of Children.toArray(children)) {
    const element = unwrapElement(child);
    const type = isValidElement(element) ? typeOf(element) : undefined;
    if (type === LocatorMapPin) pins.push(element as PinElement);
    else if (type === Fragment) {
      const inside = sortChildren(
        (element as ReactElement<{ children?: ReactNode }>).props.children,
      );
      pins.push(...inside.pins);
      others.push(...inside.others);
    } else others.push(child);
  }
  return { pins, others };
}

export interface LocatorMapOwnProps {
  /** What the map shows, such as "Our offices": its name for a screen reader. */
  label: string;
  /**
   * What is under the pins: the outline of the world, a drawing of your own, or a picture with its edges in degrees.
   * Default `"world"`, which asks nobody for anything.
   */
  map?: LocatorMapSource | undefined;
  /** `"fit"` closes in on the pins, `"all"` shows the whole map. Default `"fit"`. */
  view?: "fit" | "all" | undefined;
  /** The land as a calm surface or as fine lines. Default `"solid"`. */
  land?: "solid" | "outline" | undefined;
  /** Width by height. Default 1.6 for the world closed in on, and else the shape of the map itself. */
  ratio?: number | undefined;
  /** The chosen place, when you keep it. */
  value?: string | null | undefined;
  /** The place chosen at the start. Default none. */
  defaultValue?: string | null | undefined;
  /** Runs when somebody chooses a place, by its pin or by its row. */
  onValueChange?: ((value: string) => void) | undefined;
  /** Whether people can move the map and enlarge it. Default `false`. */
  interactive?: boolean | undefined;
  /** The same places as rows, with their notes. Beside the map it goes below it where there is little room. Default `"none"`. */
  list?: "none" | "beside" | "below" | undefined;
  /** The words, for another language. */
  labels?: Partial<LocatorMapLabels> | undefined;
  /** The LocatorMapPins, straight in it, in the order of the list. What else you put in stands below the map. */
  children?: ReactNode | undefined;
}

export type LocatorMapProps = LocatorMapOwnProps &
  Omit<PartProps<"figure">, keyof LocatorMapOwnProps>;

/** A map's width in px until it is measured, as on a server. */
const GUESS = 640;
/** The world goes on beyond the edge, so it fades there instead of being cut. */
const fade =
  "[mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,#000_8%,#000_92%,transparent),linear-gradient(transparent,#000_10%,#000_90%,transparent)]";
/** Pins closer than this, in px, stand as one. */
const LEAST = 28;
/** About how wide a letter of a name is, in px, until the names are measured. */
const LETTER = 7;

const landClasses = {
  solid: "fill-[color-mix(in_oklab,var(--muted-foreground)_18%,var(--background))]",
  outline: "fill-none stroke-muted-foreground/60",
};

/** The places come as JSON: their list is a new one at each render, though mostly with the same places. */
function useFrame(
  map: LocatorMapSource,
  places: string,
  view: "fit" | "all",
  ratio: number | undefined,
  room: number,
) {
  return useMemo(() => {
    const read = JSON.parse(places) as [number | null, number | null][];
    const known = read.map(([latitude, longitude]) => ({
      latitude: latitude ?? Number.NaN,
      longitude: longitude ?? Number.NaN,
    }));
    return frameOf(map, known, { view, ratio, room });
  }, [map, places, view, ratio, room]);
}

/**
 * Shows where your offices or shops are on a map that is drawn with the page: no tiles, no key, and nobody
 * else hears of the visitor. Pins that would lie on each other stand as one, and a list has them all.
 */
export const LocatorMap = forwardRef<HTMLElement, LocatorMapProps>(function LocatorMap(
  {
    label,
    map = "world",
    view = "fit",
    land = "solid",
    ratio,
    value: givenValue,
    defaultValue = null,
    onValueChange,
    interactive = false,
    list = "none",
    labels,
    children,
    ...props
  },
  ref,
) {
  const words = useMemo(() => ({ ...english, ...labels }) as LocatorMapLabels, [labels]);
  const [value, setValue] = useControllableState<string | null>({
    value: givenValue,
    defaultValue,
    onValueChange: (next) => next !== null && onValueChange?.(next),
  });

  const { pins, others } = sortChildren(children);
  const frame = useFrame(
    map,
    JSON.stringify(pins.map(({ props }) => [props.latitude, props.longitude])),
    view,
    ratio,
    // The buttons stand in a corner of it.
    interactive ? 0.16 : 0.1,
  );
  const { points, viewBox } = frame;
  const places = pins.map(({ props }, index): Place => {
    const { value, title, description, latitude, longitude, variant, children } = props;
    return {
      ...{ value, title, description, latitude, longitude, note: children },
      variant: variant ?? (list === "none" ? "pin" : "number"),
      number: index + 1,
      isOutside: !points[index],
    };
  });
  useEffect(() => {
    for (const { latitude, longitude, title } of places) {
      if (Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180) continue;
      warnOnce(
        `the LocatorMapPin "${title}" has no place on earth: latitude ${latitude}, longitude ${longitude}. Are the two swapped?`,
      );
    }
  });

  const stage = useRef<HTMLDivElement>(null);
  const measured = useElementSize(stage);
  const actions = useRef<PanZoomActions>(null);
  const seen = useRef({ x: 0.5, y: 0.5, zoom: 1 });
  const [zoom, setZoom] = useState(1);
  const width = (measured?.width || GUESS) * zoom;
  const size = { width, height: (width * viewBox[3]) / viewBox[2] };
  const groups = joinPins(points, size, LEAST);

  const [names, setNames] = useState<Readonly<Record<string, number>>>({});
  const alone = groups.map(({ members, x, y }) => {
    const place = places[members[0] as number] as Place;
    const isNamed = members.length === 1 && place.variant === "label";
    const isTall = members.length === 1 && place.variant === "pin";
    return {
      x,
      y,
      isTall,
      name: isNamed ? (names[place.value] ?? place.title.length * LETTER) : 0,
    };
  });
  const sides = placeNames(alone, size);
  useIsomorphicLayoutEffect(() => {
    const found: Record<string, number> = {};
    for (const name of stage.current?.querySelectorAll<HTMLElement>("[data-name-of]") ?? []) {
      // Also of one that is folded away. In a test nothing has a width.
      if (name.scrollWidth > 0) found[name.dataset.nameOf as string] = name.scrollWidth;
    }
    setNames((last) =>
      Object.entries(found).every(([key, width]) => last[key] === width)
        ? last
        : { ...last, ...found },
    );
  });

  /** The place that the focus is at, or was at before its pin joined another one or came apart from it. */
  const focused = useRef<string | null>(null);
  useFocusHandover(stage, groups.map(({ members }) => members.join()).join(" "), () => {
    const at = groups.findIndex(({ members }) =>
      members.some((member) => places[member]?.value === focused.current),
    );
    const all = stage.current?.querySelectorAll<HTMLElement>("[data-slot=locator-map-place]");
    return all?.[at]?.querySelector("button");
  });

  const picture = typeof map !== "string" && "src" in map ? map : undefined;
  const [broken, setBroken] = useState<string | null>(null);
  const isBroken = picture !== undefined && picture.src === broken;
  const [lists, setLists] = useState(0);
  const context: MapValue = {
    ...{ label, words, places, value },
    choose(next, fromRow) {
      setValue(next);
      const point = points[places.findIndex((place) => place.value === next)];
      const room = stage.current?.closest("[data-slot=pan-zoom-frame]");
      if (!fromRow || !point || !room || !measured) return;
      // In px from the middle of what shows.
      const { x, y, zoom } = seen.current;
      const across = (point.x - x) * measured.width * zoom;
      const down = (point.y - y) * measured.height * zoom;
      if (Math.abs(across) < room.clientWidth / 2 && Math.abs(down) < room.clientHeight / 2) return;
      actions.current?.panBy(across, down);
    },
    addList() {
      setLists((count) => count + 1);
      return () => setLists((count) => count - 1);
    },
  };

  const share = (part: number, whole: number) => `${round((100 * part) / whole)}%`;
  const drawing = (
    // A map isn't turned round for a language that is written from right to left.
    <div
      ref={stage}
      dir="ltr"
      data-slot="locator-map-stage"
      className="relative isolate w-full"
      style={{ aspectRatio: `${round(viewBox[2])} / ${round(viewBox[3])}` }}
    >
      {picture ? (
        <div
          data-slot="locator-map-picture"
          className="absolute inset-0 -z-1 overflow-hidden rounded-(--glowyx-radius-media,--theme(--radius-xl))"
        >
          <Image
            src={picture.src}
            darkSrc={picture.darkSrc}
            alt=""
            shape="square"
            draggable={false}
            className="absolute max-w-none"
            style={{
              left: share(-viewBox[0], viewBox[2]),
              top: share(-viewBox[1], viewBox[3]),
              width: share(picture.width, viewBox[2]),
              height: share(picture.height, viewBox[3]),
            }}
            onStatusChange={(status) => setBroken(status === "error" ? picture.src : null)}
          />
        </div>
      ) : (
        <svg
          aria-hidden="true"
          data-slot="locator-map-land"
          data-land={land}
          viewBox={viewBox.map(round).join(" ")}
          className={cn(
            "pointer-events-none absolute inset-0 -z-1 block size-full",
            // The frame may be higher than the map, whose land goes on there.
            interactive ? "overflow-visible" : map === "world" && view === "fit" && fade,
          )}
        >
          <path
            data-slot="locator-map-land-path"
            d={frame.path}
            fillRule="evenodd"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            className={cn(
              "[stroke-width:calc(1px/var(--glowyx-pan-zoom-level,1))] forced-colors:fill-none forced-colors:stroke-[CanvasText]",
              landClasses[land],
            )}
          />
        </svg>
      )}
      {groups.map(({ members, x, y }, index) => {
        const first = members[0] as number;
        const place = places[first] as Place;
        const isChosen = members.some((member) => places[member]?.value === value);
        return (
          // biome-ignore lint/a11y/noStaticElementInteractions: it only remembers where the focus is
          <div
            key={place.value}
            data-slot="locator-map-place"
            data-fixed-size=""
            className={cn("absolute size-0", isChosen ? "z-2" : "z-1 focus-within:z-3 hover:z-3")}
            style={{ insetInlineStart: share(x, 1), top: share(y, 1) }}
            onFocus={() => {
              focused.current = place.value;
            }}
          >
            {members.length > 1 ? (
              <Joined
                places={members.map((member) => places[member] as Place)}
                isChosen={isChosen}
              />
            ) : (
              <PinContext.Provider value={{ place, isChosen, side: sides[index] as NameSide }}>
                {pins[first]}
              </PinContext.Provider>
            )}
          </div>
        );
      })}
    </div>
  );

  const hasList = list !== "none" || (isBroken && lists === 0);
  return usePart(
    "figure",
    "locator-map",
    "@container/locator-map flex [:where(&)]:m-0 w-full min-w-0 flex-col gap-6",
    {
      ...props,
      children: (
        <MapContext.Provider value={context}>
          <div
            data-slot="locator-map-layout"
            data-list={list}
            className={cn(
              "grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-6",
              list === "beside" &&
                !isBroken &&
                "@2xl/locator-map:grid-cols-[minmax(0,1fr)_minmax(0,var(--glowyx-locator-map-list-width,17rem))] @2xl/locator-map:gap-8",
            )}
          >
            {isBroken ? null : interactive ? (
              <PanZoom
                label={words.map(label)}
                labels={words.zoom}
                actionsRef={actions}
                maxZoom={frame.maxZoom}
                onViewChange={(next) => {
                  seen.current = next;
                }}
                onViewCommitted={(next) => setZoom(next.zoom)}
                className="bg-transparent [&_[data-slot=pan-zoom-shape]]:max-h-none"
              >
                <PanZoomContent width={viewBox[2]} height={viewBox[3]}>
                  {drawing}
                </PanZoomContent>
                <PanZoomControls parts={["in", "out", "fit", "move"]} />
              </PanZoom>
            ) : (
              drawing
            )}
            {hasList ? <Rows places={places} aria-label={words.list(label)} /> : null}
          </div>
          {others}
        </MapContext.Provider>
      ),
    },
    ref,
    { "aria-label": label },
  );
});

const round = (n: number) => Math.round(n * 100) / 100;

const PinContext = createContext<{ place: Place; isChosen: boolean; side: NameSide } | null>(null);

const target =
  "group/pin absolute flex min-h-6 min-w-6 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-full border-0 bg-transparent p-0 text-foreground outline-none";
/** On the mark and not on the target, which is larger than what is seen. */
const mark = cn(
  "flex items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-background",
  "shadow-[0_1px_3px_--theme(--color-black/30%)] motion-safe:transition-[scale,box-shadow] motion-safe:duration-150",
  "group-hover/pin:scale-110 group-aria-[current=true]/pin:scale-125",
  "group-aria-[current=true]/pin:shadow-[0_0_0.875rem_0.125rem_color-mix(in_oklab,var(--glow-1,var(--primary))_60%,transparent)]",
  "group-focus-visible/pin:outline-(length:--glowyx-ring-width,3px) group-focus-visible/pin:outline-ring group-focus-visible/pin:outline-offset-2",
  "forced-colors:border forced-colors:border-[CanvasText] forced-colors:group-aria-[current=true]/pin:bg-[Highlight]",
);
const middle = "-translate-1/2 start-0 top-0";
const digits = "font-semibold text-xs/none tabular-nums";

/**
 * One place: a pin on the map and a row in the list. It goes straight into a LocatorMap, which reads where it is. A
 * press opens its note.
 */
export const LocatorMapPin = forwardRef<HTMLButtonElement, LocatorMapPinProps>(
  function LocatorMapPin({ value, title, description, children, className, ...props }, ref) {
    const { choose } = useMap("LocatorMapPin");
    const pin = useContext(PinContext);
    if (!pin) throw new Error("Glowyx UI: LocatorMapPin must be straight inside a LocatorMap.");
    const { place, isChosen, side } = pin;
    const { variant } = place;
    // eslint-disable-next-line -- the map has read them, and a button knows none of them
    const { latitude: _, longitude: __, variant: ___, ...own } = props;
    return (
      <Popover onOpenChange={(open) => open && choose(value)}>
        <PopoverTrigger
          ref={ref}
          aria-label={nameOf(place)}
          aria-current={isChosen || undefined}
          {...own}
          data-slot="locator-map-pin"
          data-variant={variant}
          className={cn(
            target,
            variant === "pin" ? "-translate-x-1/2 start-0 bottom-0 origin-bottom" : middle,
            className,
          )}
        >
          {variant === "pin" ? (
            <Teardrop />
          ) : (
            <span
              data-slot="locator-map-pin-mark"
              className={cn(mark, variant === "number" ? "size-6" : "size-3", digits)}
            >
              {variant === "number" ? place.number : null}
            </span>
          )}
          {variant === "label" ? (
            <span
              data-slot="locator-map-pin-name"
              data-name-of={value}
              data-side={side}
              dir="auto"
              className={cn(
                "absolute overflow-hidden whitespace-nowrap font-medium text-xs/6 text-shadow-[0_0_3px_var(--background),0_0_3px_var(--background)] group-hover/pin:underline",
                side === "left" ? "end-full pe-1" : "start-full ps-1",
                side === "none" && "invisible w-0",
              )}
            >
              {title}
            </span>
          ) : null}
        </PopoverTrigger>
        <PopoverContent size="auto" className="min-w-40 max-w-72">
          <PopoverTitle>{title}</PopoverTitle>
          {description ? <PopoverDescription>{description}</PopoverDescription> : null}
          {children ? <Note>{children}</Note> : null}
        </PopoverContent>
      </Popover>
    );
  },
);

/** Its tip is the place. */
function Teardrop() {
  return (
    <svg
      aria-hidden="true"
      data-slot="locator-map-pin-mark"
      viewBox="0 0 24 32"
      className={cn(
        "block h-8 w-6 origin-bottom overflow-visible fill-primary stroke-background drop-shadow-[0_1px_2px_--theme(--color-black/30%)]",
        "motion-safe:transition-[scale,filter] motion-safe:duration-150 group-hover/pin:scale-110 group-aria-[current=true]/pin:scale-125",
        "group-aria-[current=true]/pin:drop-shadow-[0_0_0.5rem_color-mix(in_oklab,var(--glow-1,var(--primary))_70%,transparent)]",
        "rounded-lg group-focus-visible/pin:outline-(length:--glowyx-ring-width,3px) group-focus-visible/pin:outline-ring group-focus-visible/pin:outline-offset-2",
        "forced-colors:fill-[ButtonText] forced-colors:stroke-[Canvas] forced-colors:group-aria-[current=true]/pin:fill-[Highlight]",
      )}
    >
      <path
        data-slot="locator-map-pin-shape"
        strokeWidth={2}
        strokeLinejoin="round"
        d="M12 31C9 25 2 19 2 11.5a10 10 0 0 1 20 0C22 19 15 25 12 31Z"
      />
      <circle
        data-slot="locator-map-pin-eye"
        cx={12}
        cy={11.5}
        r={3.5}
        className="fill-primary-foreground stroke-none forced-colors:fill-[Canvas]"
      />
    </svg>
  );
}

/** Pins that would lie on each other. */
function Joined({ places, isChosen }: { places: readonly Place[]; isChosen: boolean }) {
  const { words } = useMap("LocatorMapPin");
  const count = words.joined(places.length);
  return (
    <Popover>
      <PopoverTrigger
        aria-label={`${count}: ${places.map(({ title }) => title).join(", ")}`}
        aria-current={isChosen || undefined}
        data-slot="locator-map-joined"
        className={cn(target, middle)}
      >
        <span
          data-slot="locator-map-joined-mark"
          className={cn(
            mark,
            // The other way round than a number, and with a second line: this one counts.
            digits,
            "size-7 bg-background text-primary ring-primary outline-1 outline-primary/50 outline-offset-4",
          )}
        >
          {places.length}
        </span>
      </PopoverTrigger>
      <PopoverContent size="md" padding="none">
        <PopoverTitle className="px-4 pt-3">{count}</PopoverTitle>
        <Rows places={places} aria-label={count} className="p-1.5" />
      </PopoverContent>
    </Popover>
  );
}

const Note = ({ children }: { children: ReactNode }) => (
  <div
    data-slot="locator-map-note"
    className="min-w-0 text-muted-foreground text-sm/6 wrap-anywhere"
  >
    {children}
  </div>
);

type RowsProps = ComponentPropsWithoutRef<"ul"> & { places: readonly Place[] };

const Rows = forwardRef<HTMLUListElement, RowsProps>(function Rows(
  { places, className, ...props },
  ref,
) {
  const { words, value, choose } = useMap("LocatorMapList");
  const root = useRef<HTMLUListElement>(null);
  // A long list that scrolls by itself shows the row of the pin that was pressed. The page stays where it is.
  useEffect(() => {
    const box = root.current;
    const row = box?.querySelector<HTMLElement>(":scope > [data-current]");
    if (value === null || !box || !row || box.scrollHeight <= box.clientHeight) return;
    const [outer, inner] = [box.getBoundingClientRect(), row.getBoundingClientRect()];
    if (inner.top < outer.top) box.scrollTop -= outer.top - inner.top;
    else if (inner.bottom > outer.bottom) box.scrollTop += inner.bottom - outer.bottom;
  }, [value]);
  return (
    <ul
      data-slot="locator-map-list"
      {...props}
      ref={useMergedRefs(ref, root)}
      // Safari takes a list without marks for none.
      // biome-ignore lint/a11y/noRedundantRoles: see above
      role="list"
      className={cn("m-0 flex min-w-0 list-none flex-col gap-1 p-0", className)}
    >
      {places.map((place) => {
        const isChosen = place.value === value;
        return (
          <li
            key={place.value}
            data-slot="locator-map-row"
            data-current={isChosen ? "" : undefined}
            className={cn(
              "relative flex min-w-0 gap-3 rounded-lg px-3 py-2.5 data-current:bg-muted not-data-current:has-[[data-slot=locator-map-row-button]:hover]:bg-muted/60",
              "forced-colors:data-current:outline-1 forced-colors:data-current:outline-[Highlight] forced-colors:data-current:-outline-offset-1",
            )}
          >
            {place.variant === "number" ? (
              <span
                aria-hidden="true"
                data-slot="locator-map-row-number"
                className={cn(
                  "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full",
                  digits,
                  isChosen
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {place.number}
              </span>
            ) : null}
            <div data-slot="locator-map-row-text" className="min-w-0 flex-1">
              <button
                type="button"
                aria-current={isChosen || undefined}
                data-slot="locator-map-row-button"
                onClick={() => choose(place.value, true)}
                className={cn(
                  "block w-full cursor-(--glowyx-cursor-action,pointer) border-0 bg-transparent p-0 text-start text-sm/6 outline-none",
                  // Its ring goes round the row, inside the edge: a list that scrolls would cut it off.
                  "after:pointer-events-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:inset-ring-(length:--glowyx-ring-width,3px) focus-visible:after:inset-ring-ring",
                  "forced-colors:focus-visible:after:outline-3 forced-colors:focus-visible:after:outline-[Highlight] forced-colors:focus-visible:after:-outline-offset-3",
                )}
              >
                <span data-slot="locator-map-row-title" className="block font-medium wrap-anywhere">
                  {place.title}
                </span>
                {place.description ? (
                  <span
                    data-slot="locator-map-row-description"
                    className="block text-muted-foreground wrap-anywhere"
                  >
                    {place.description}
                  </span>
                ) : null}
              </button>
              {place.note ? <Note>{place.note}</Note> : null}
              {place.isOutside ? (
                <p
                  data-slot="locator-map-row-outside"
                  className="m-0 text-muted-foreground text-xs/5 italic"
                >
                  {words.outside}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
});

export type LocatorMapListProps = Omit<ComponentPropsWithoutRef<"ul">, "children">;

/**
 * The places as rows with their notes, tied to their pins, for a place of your own in the LocatorMap. Give it a height
 * and it scrolls by itself.
 */
export const LocatorMapList = forwardRef<HTMLUListElement, LocatorMapListProps>(
  function LocatorMapList(props, ref) {
    const { places, words, label, addList } = useMap("LocatorMapList");
    const add = useRef(addList);
    useEffect(() => add.current(), []);
    return <Rows ref={ref} aria-label={words.list(label)} {...props} places={places} />;
  },
);
