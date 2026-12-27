"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { ChevronDownIcon, LocateIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  createContext,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import type { Address } from "../../lib/address-formats.js";
import type { WeeklyHours } from "../../lib/availability-utils.js";
import { formatDate, formatTimeOfDay, type HourCycle } from "../../lib/date-format.js";
import { daysBetween, localeOf, type PlainDate, type PlainDateTime } from "../../lib/date-utils.js";
import { type InstantLike, toWallTime } from "../../lib/time-zone.js";
import { AddressDisplay } from "./address-display.js";
import { Button } from "./button.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import { Field, FieldLabel } from "./field.js";
import { InlineMessage } from "./inline-message.js";
import {
  OpeningHours,
  type OpeningHoursProps,
  OpeningHoursStatus,
  OpeningHoursTable,
} from "./opening-hours.js";
import { RadioGroup, RadioGroupItem, type RadioGroupProps } from "./radio-group.js";
import { SearchField, type SearchFieldProps } from "./search-field.js";
import { SegmentedControl, SegmentedControlItem } from "./segmented-control.js";
import { Skeleton } from "./skeleton.js";
import { StockStatus, type StockStatusProps, type StockStatusValue } from "./stock-status.js";

export interface PickupPosition {
  latitude: number;
  longitude: number;
}

/** A shop, or a station with lockers. */
export interface PickupPlace {
  id: string;
  name: string;
  /** In your own words, or its parts, which are then written as its country does. */
  address?: string | Address | undefined;
  /** How far it is, in metres. */
  distance?: number | undefined;
  /** Its hours, in the time zone of the place. */
  hours?: WeeklyHours | undefined;
  /** Whether what is bought is there. A place that is out of stock can't be chosen. */
  stock?: StockStatusValue | undefined;
  /**
   * When it can be collected: a day, `"2026-12-24"`, or a day with the time at the place,
   * `"2026-12-24T16:00"`.
   */
  readyAt?: PlainDate | PlainDateTime | undefined;
  /** For your map. */
  position?: PickupPosition | undefined;
  /** Can't be chosen for another reason. Say which in `note`. Default `false`. */
  disabled?: boolean | undefined;
  /** One more line, such as "Bring your passport". */
  note?: ReactNode | undefined;
}

/** When something can be collected, in words. */
export interface PickupReady {
  /** "today", "tomorrow", "Monday" or "Monday 4 January". */
  day: string;
  /** Whether `day` is "today" or "tomorrow", which want no "on" before them. */
  isRelative: boolean;
  /** "16:00", when it is known. */
  time: string | undefined;
}

export interface PickupPickerLabels {
  /** The label of the search. Default "Town or postcode". */
  search: string;
  /** The button that asks for the position. Default "Near me". */
  locate: string;
  /** The name of the list. Default "Places to collect from". */
  list: string;
  /** Default "Map". */
  map: string;
  /** The button to the list, on a narrow page. Default "List". */
  showList: string;
  /** The button that takes the keyboard past the map. Default "Skip the map". */
  skipMap: string;
  /** Default "Ready tomorrow from 16:00". */
  ready: (ready: PickupReady) => string;
  /** Default "Opening hours". */
  hours: string;
  /** Over the chosen place when it isn't among those found. Default "Your choice so far". */
  kept: string;
  /** Default "Show all 34 places". */
  showAll: (count: number) => string;
  /** Read after a search. Default "12 places found". */
  found: (count: number) => string;
  /** Before the first search. Default "Look for a town or a postcode to see what is near it." */
  start: string;
  /** Default "Nothing near there. Try a larger town." */
  none: string;
  /** Default "The places couldn't be loaded." */
  failed: string;
  /** Default "Try again". */
  retry: string;
  /** Default "Looking for places". */
  loading: string;
  /** The visitor said no. Default "Your position isn't shared. Look for a town or a postcode instead." */
  refused: string;
  /** Default "Your position couldn't be found. Look for a town or a postcode instead." */
  unlocated: string;
  /** Those of OpeningHours. */
  openingHours: OpeningHoursProps["labels"];
  /** Those of StockStatus. */
  stock: StockStatusProps["labels"];
}

const english: PickupPickerLabels = {
  search: "Town or postcode",
  locate: "Near me",
  list: "Places to collect from",
  map: "Map",
  showList: "List",
  skipMap: "Skip the map",
  ready: ({ day, isRelative, time }) =>
    `Ready ${isRelative ? "" : "on "}${day}${time ? ` from ${time}` : ""}`,
  hours: "Opening hours",
  kept: "Your choice so far",
  showAll: (count) => `Show all ${count} places`,
  found: (count) => `${count} ${count === 1 ? "place" : "places"} found`,
  start: "Look for a town or a postcode to see what is near it.",
  none: "Nothing near there. Try a larger town.",
  failed: "The places couldn't be loaded.",
  retry: "Try again",
  loading: "Looking for places",
  refused: "Your position isn't shared. Look for a town or a postcode instead.",
  unlocated: "Your position couldn't be found. Look for a town or a postcode instead.",
  openingHours: undefined,
  stock: undefined,
};

const milesIn = ["US", "GB", "LR", "MM"];
const feetIn = ["US", "LR"];

/** "850 m", "1.2 km", "0.4 mi": as people say it, and no more exact than a way through streets is. */
function writeDistance(
  metres: number,
  units: "auto" | "km" | "mi",
  locale: Intl.LocalesArgument,
  unitDisplay: "short" | "long",
): string {
  const region = localeOf(locale).maximize().region ?? "";
  const inMiles = units === "auto" ? milesIn.includes(region) : units === "mi";
  const far = metres / (inMiles ? 1609.344 : 1000);
  const write = (value: number, unit: string, maximumFractionDigits = 0) =>
    new Intl.NumberFormat(locale, {
      style: "unit",
      unit,
      unitDisplay,
      maximumFractionDigits,
    }).format(value);
  if (far >= (inMiles ? 0.1 : 0.995))
    return write(far, inMiles ? "mile" : "kilometer", far < 9.95 ? 1 : 0);
  const [unit, length] = !inMiles
    ? ["meter", 1]
    : feetIn.includes(region)
      ? ["foot", 0.3048]
      : ["yard", 0.9144];
  return write(Math.max(10, Math.round(metres / length / 10) * 10), unit);
}

type Phase = "start" | "loading" | "ready" | "none" | "error";
type Ask = { text: string } | { position: PickupPosition };

interface Shared {
  places: readonly PickupPlace[];
  /** The chosen place, also when it isn't among those found any more. */
  chosen: PickupPlace | undefined;
  value: string | null;
  choose: (value: string | null) => void;
  phase: Phase;
  /** How many times somebody has asked. */
  asked: number;
  ask: ((ask: Ask) => void) | undefined;
  retry: (() => void) | undefined;
  canSearch: boolean;
  canLocate: boolean;
  units: "auto" | "km" | "mi";
  locale: Intl.LocalesArgument;
  hourCycle: HourCycle;
  timeZone: string;
  now: InstantLike | undefined;
  size: "sm" | "md";
  words: PickupPickerLabels;
  group: Pick<RadioGroupProps, "name" | "required" | "disabled" | "readOnly">;
  /** What a narrow page shows, when there is a map. */
  view: string;
  setView: (view: string) => void;
}

const PickupPickerContext = createContext<Shared | null>(null);

function usePickupPicker(part: string): Shared {
  const shared = useContext(PickupPickerContext);
  if (!shared) throw new Error(`${part} belongs inside a <PickupPicker>.`);
  return shared;
}

export interface PickupPickerOwnProps {
  /** The places to choose from, the nearest first. */
  places: readonly PickupPlace[];
  /** The `id` of the chosen place, when you hold it. `null` is none. */
  value?: string | null | undefined;
  /** The one that is chosen at the start, and after a reset of the form. Default `null`. */
  defaultValue?: string | null | undefined;
  /** Called with the `id` of the place somebody chooses. */
  onValueChange?: ((value: string | null) => void) | undefined;
  /**
   * Finds places for a town or a postcode, and passes them in as `places`. An emptied field gives
   * `""`. Return a promise, and the list shows that it is loading, or that it failed. `signal` is
   * aborted when somebody looks for something else meanwhile.
   */
  onSearch?: ((text: string, signal: AbortSignal) => unknown) | undefined;
  /**
   * The same for the visitor's position. With it there is a "Near me" button, and only a press on that
   * asks the browser for the position.
   */
  onLocate?: ((position: PickupPosition, signal: AbortSignal) => unknown) | undefined;
  /** Where the search stands, when you hold that too. Default: worked out from the promises. */
  status?: "loading" | "ready" | "error" | undefined;
  /** What distances are written in. Default `"auto"`: miles where the locale's country uses them. */
  units?: "auto" | "km" | "mi" | undefined;
  /** The language of the distances, days and times. Default: the reader's. */
  locale?: Intl.LocalesArgument | undefined;
  /** 12 for AM and PM, or 24. Default: the locale's. */
  hourCycle?: HourCycle | undefined;
  /** The time on the server, so that its HTML says already which places are open. */
  now?: InstantLike | undefined;
  /** The size of the rows and the text. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Submits the `id` of the chosen place with a form under this name. */
  name?: string | undefined;
  /** Whether the form needs a choice. Default `false`. */
  required?: boolean | undefined;
  /** Nothing can be chosen. Default `false`. */
  disabled?: boolean | undefined;
  /** The choice can be read, not changed. Default `false`. */
  readOnly?: boolean | undefined;
  /** Your own words. Those you leave out are English. */
  labels?:
    | { [Name in keyof PickupPickerLabels]?: PickupPickerLabels[Name] | undefined }
    | undefined;
  /** Default: the search, if there is something to search with, and the list. */
  children?: ReactNode | undefined;
}

export type PickupPickerProps = PickupPickerOwnProps &
  Omit<PartProps<"div">, keyof PickupPickerOwnProps>;

/** Finds a shop or a parcel station near by. The places come from you, and so does the search. */
export const PickupPicker = forwardRef<HTMLDivElement, PickupPickerProps>(function PickupPicker(
  {
    places,
    value: valueProp,
    defaultValue = null,
    onValueChange,
    onSearch,
    onLocate,
    status,
    units = "auto",
    locale,
    hourCycle,
    now,
    size = "md",
    name,
    required,
    disabled,
    readOnly,
    labels,
    children,
    ...props
  },
  forwardedRef,
) {
  const settings = useDateSettings({ locale, hourCycle, now });
  const { key, ref } = useFormReset(forwardedRef);
  const [value, setValue] = useResetValue<string | null>(key, valueProp, defaultValue);
  const [view, setView] = useState("list");
  const words: PickupPickerLabels = {
    ...english,
    ...Object.fromEntries(Object.entries(labels ?? {}).filter(([, word]) => word !== undefined)),
  };

  // A search brings other places. What was chosen before it is still chosen, and has to be shown.
  const found = places.find(({ id }) => id === value);
  const [last, setLast] = useState(found);
  if (found && found !== last) setLast(found);
  // How far it is from the last place somebody looked for says nothing about this one.
  const kept = last && last.id === value ? { ...last, distance: undefined } : undefined;

  const [asks, setAsks] = useState<{ count: number; ask: Ask | null }>({ count: 0, ask: null });
  const { run, pending, error } = useAsyncAction(
    ({ signal }, ask: Ask) =>
      "text" in ask ? onSearch?.(ask.text, signal) : onLocate?.(ask.position, signal),
    { overlap: "replace" },
  );
  const ask = (next: Ask) => {
    setAsks(({ count }) => ({ count: count + 1, ask: next }));
    run(next);
  };

  const hasAsked = asks.ask !== null && !("text" in asks.ask && asks.ask.text === "");
  const canAsk = onSearch !== undefined || onLocate !== undefined;
  const state = status ?? (pending ? "loading" : error ? "error" : "ready");
  let phase: Phase = state;
  if (state === "ready" && places.length === 0) phase = hasAsked || !canAsk ? "none" : "start";

  const { announce, region } = useAnnounce();
  const news = `${asks.count} ${phase} ${places.length}`;
  const heard = useRef(news);
  const says =
    phase === "ready"
      ? words.found(places.length)
      : phase === "none"
        ? words.none
        : phase === "error"
          ? words.failed
          : "";
  useEffect(() => {
    if (heard.current === news) return;
    heard.current = news;
    // Not what was there when the page came, nor what an emptied field brings back.
    if (hasAsked) announce(says);
  }, [announce, hasAsked, news, says]);

  const shared: Shared = {
    places,
    chosen: found ?? kept,
    value,
    choose: (next) => {
      onValueChange?.(next);
      setValue(next);
    },
    phase,
    asked: asks.count,
    ask,
    retry: asks.ask ? () => asks.ask && ask(asks.ask) : undefined,
    canSearch: onSearch !== undefined,
    canLocate: onLocate !== undefined,
    units,
    locale: settings.locale,
    hourCycle: settings.hourCycle,
    timeZone: settings.timeZone,
    now: settings.now,
    size,
    words,
    group: { name, required, disabled, readOnly },
    view,
    setView,
  };

  return (
    <PickupPickerContext.Provider value={shared}>
      {usePart(
        "div",
        "pickup-picker",
        "group/pickup-picker @container relative w-full min-w-0",
        {
          ...props,
          children: (
            <>
              <div
                data-slot="pickup-picker-layout"
                className={cn(
                  "grid grid-cols-[minmax(0,1fr)] gap-4",
                  // Beside each other from 42rem, with the search over the list.
                  "@2xl:has-[>[data-slot=pickup-picker-map]]:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] @2xl:has-[>[data-slot=pickup-picker-map]]:grid-rows-[auto_minmax(0,1fr)]",
                )}
              >
                {children ?? (
                  <>
                    {canAsk && <PickupPickerSearch />}
                    <PickupPickerList />
                  </>
                )}
              </div>
              {region}
            </>
          ),
        },
        ref as ForwardedRef<HTMLElement>,
        { "data-size": size, "data-status": phase },
      )}
    </PickupPickerContext.Provider>
  );
});

export interface PickupPickerSearchOwnProps {
  /** The text at the start. It isn't looked for: pass the places that belong to it. Default `""`. */
  defaultQuery?: string | undefined;
  /** How long people have to stop typing until it searches, in milliseconds. `0` waits for Enter. Default `500`. */
  delay?: number | undefined;
  /** Shown in the empty field, such as `"Graz or 8010"`. */
  placeholder?: string | undefined;
  /** More props for the SearchField. */
  fieldProps?:
    | Omit<SearchFieldProps, "defaultValue" | "value" | "delay" | "placeholder" | "onSearch">
    | undefined;
  /** What is wrong, in place of what the browser says about the position. */
  error?: ReactNode | undefined;
  /** Filters, below the field. */
  children?: ReactNode | undefined;
}

export type PickupPickerSearchProps = PickupPickerSearchOwnProps &
  Omit<PartProps<"div">, keyof PickupPickerSearchOwnProps>;

/** The field for a town or a postcode, and the button that asks for the visitor's position. */
export const PickupPickerSearch = forwardRef<HTMLDivElement, PickupPickerSearchProps>(
  function PickupPickerSearch(
    { defaultQuery, delay = 500, placeholder, fieldProps, error, children, ...props },
    ref,
  ) {
    const { ask, canSearch, canLocate, phase, size, words, group } =
      usePickupPicker("PickupPickerSearch");
    const [locating, setLocating] = useState(false);
    const [problem, setProblem] = useState<"refused" | "unlocated" | null>(null);
    // The field starts again without its text, which isn't what the list is about any more.
    const [clears, setClears] = useState(0);
    /** The position that is awaited. It may take seconds, and somebody who types meanwhile has gone on. */
    const awaited = useRef<object | null>(null);
    useEffect(
      () => () => {
        awaited.current = null;
      },
      [],
    );
    const goOn = () => {
      awaited.current = null;
      setLocating(false);
      setProblem(null);
    };

    const locate = () => {
      const mine = {};
      setProblem(null);
      // Browsers leave it out on a page without https.
      if (!navigator.geolocation) {
        setProblem("unlocated");
        return;
      }
      awaited.current = mine;
      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        ({ coords: { latitude, longitude } }) => {
          if (awaited.current !== mine) return;
          setLocating(false);
          setClears((count) => count + 1);
          ask?.({ position: { latitude, longitude } });
        },
        ({ code }) => {
          if (awaited.current !== mine) return;
          setLocating(false);
          setProblem(code === 1 ? "refused" : "unlocated");
        },
        // A shop is as near from the last street corner, and the first answer comes at once.
        { maximumAge: 300_000, timeout: 15_000 },
      );
    };

    const message = error ?? (problem && words[problem]);
    return usePart(
      "div",
      "pickup-picker-search",
      "flex min-w-0 flex-col gap-3",
      {
        ...props,
        children: (
          <>
            <div data-slot="pickup-picker-ask" className="flex flex-wrap items-end gap-2">
              {canSearch && (
                // A Field of its own, or its label would become that of a Field around the picker.
                <Field className="min-w-0 flex-[1_1_12rem]">
                  <FieldLabel>{words.search}</FieldLabel>
                  <SearchField
                    key={clears}
                    autoComplete="postal-code"
                    disabled={group.disabled}
                    size={size}
                    {...fieldProps}
                    defaultValue={clears === 0 ? defaultQuery : undefined}
                    placeholder={placeholder}
                    delay={delay}
                    loading={phase === "loading"}
                    loadingLabel={words.loading}
                    onValueChange={(...change) => {
                      fieldProps?.onValueChange?.(...change);
                      goOn();
                    }}
                    onSearch={(text) => {
                      goOn();
                      ask?.({ text });
                    }}
                    onKeyDown={(event) => {
                      fieldProps?.onKeyDown?.(event);
                      // Looks for the town, and doesn't send the order around it.
                      if (event.key === "Enter") event.preventDefault();
                    }}
                  />
                </Field>
              )}
              {canLocate && (
                <Button
                  variant="outline"
                  size={size}
                  loading={locating}
                  disabled={group.disabled}
                  onClick={locate}
                >
                  <LocateIcon aria-hidden="true" />
                  {words.locate}
                </Button>
              )}
            </div>
            <InlineMessage
              data-slot="pickup-picker-problem"
              tone="warning"
              live="polite"
              className="empty:hidden"
            >
              {message}
            </InlineMessage>
            {children}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

/** Whether somebody can collect it there. The words say why not. */
const canCollect = ({ stock, disabled }: PickupPlace) =>
  !disabled && stock !== "out-of-stock" && stock !== "discontinued";

/** "Ready tomorrow from 16:00", by the calendar of the place. */
function useReady({ readyAt, hours }: PickupPlace): string | undefined {
  const { locale, hourCycle, timeZone, now, words } = usePickupPicker("PickupPickerItem");
  const time = useNow({ now });
  if (!readyAt) return undefined;
  const [day = "", clock] = readyAt.split("T");
  const today = time === null ? null : toWallTime(time, hours?.timeZone ?? timeZone).slice(0, 10);
  const away = today === null ? null : daysBetween(today, day);
  const isRelative = away === 0 || away === 1;
  return words.ready({
    day: isRelative
      ? new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(away, "day")
      : formatDate(day, {
          locale,
          parts:
            away !== null && away > 0 && away < 7
              ? { weekday: "long" }
              : { weekday: "long", day: "numeric", month: "long" },
        }),
    isRelative,
    time: clock && formatTimeOfDay(clock.slice(0, 5), { locale, hourCycle }),
  });
}

/** What was written about whether it is there, and from when. */
function Stock({ place, id }: { place: PickupPlace; id?: string }) {
  const { size, words } = usePickupPicker("PickupPickerItem");
  const ready = useReady(place);
  if (place.stock)
    return (
      <StockStatus id={id} size={size} status={place.stock} detail={ready} labels={words.stock} />
    );
  return ready ? (
    <span id={id} data-slot="pickup-picker-ready">
      {ready}
    </span>
  ) : null;
}

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

function PlaceAddress({ place, id }: { place: PickupPlace; id?: string }) {
  const { locale, size } = usePickupPicker("PickupPickerItem");
  const { address } = place;
  if (!address) return null;
  return (
    <span
      id={id}
      data-slot="pickup-picker-address"
      className={cn(
        "text-muted-foreground wrap-break-word",
        size === "sm" ? "text-xs/4" : "text-sm/5",
      )}
    >
      {typeof address === "string" ? (
        // Of another script than the page perhaps, where its number would change sides.
        <bdi>{address}</bdi>
      ) : (
        <AddressDisplay
          address={address}
          from={address.country}
          hide={["name"]}
          layout="inline"
          locale={locale}
          className="text-[length:inherit]/[inherit]"
        />
      )}
    </span>
  );
}

/**
 * What can be pressed lies over the surface that chooses the place, whoever wrote it. Without weight, so
 * that a class such as `absolute` on it wins.
 */
const lifted =
  "[:where(&)_:where(:is(a,button,input,select,textarea,summary,label,[role=button],[role=link]):not([data-slot=radio-group-item]))]:relative [:where(&)_:where(:is(a,button,input,select,textarea,summary,label,[role=button],[role=link]):not([data-slot=radio-group-item]))]:z-2";

export interface PickupPickerItemOwnProps {
  /** The place that is drawn, as it is in `places`. */
  place: PickupPlace;
  /** More about it, at the end of the row. */
  children?: ReactNode | undefined;
}

export type PickupPickerItemProps = PickupPickerItemOwnProps &
  Omit<PartProps<"div">, keyof PickupPickerItemOwnProps>;

/** One place: how far it is, whether it is open, whether what is bought is there. The whole row chooses it. */
export const PickupPickerItem = forwardRef<HTMLDivElement, PickupPickerItemProps>(
  function PickupPickerItem({ place, children, ...props }, ref) {
    const { places, chosen, units, locale, hourCycle, now, size, words } =
      usePickupPicker("PickupPickerItem");
    const id = useId();
    const { name, distance, hours, stock, readyAt, address, note } = place;
    const isKept = chosen?.id === place.id && !places.some((each) => each.id === place.id);
    const isFree = canCollect(place);
    const isSmall = size === "sm";

    const facts = (
      <div data-slot="pickup-picker-facts" className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {hours && <OpeningHoursStatus id={`${id}-hours`} announce={false} />}
        <Stock place={place} id={`${id}-stock`} />
        {hours && (
          <CollapsibleTrigger
            id={`${id}-trigger`}
            aria-labelledby={`${id}-trigger ${id}-name`}
            className={cn(
              "group/hours -mx-1 inline-flex min-h-6 items-center gap-1 rounded-sm px-1 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline",
              isSmall ? "text-xs/4" : "text-sm/5",
            )}
          >
            {words.hours}
            <ChevronDownIcon
              data-slot="pickup-picker-chevron"
              aria-hidden="true"
              className="size-3.5 shrink-0 transition-transform duration-150 group-data-panel-open/hours:rotate-180 motion-reduce:transition-none"
            />
          </CollapsibleTrigger>
        )}
      </div>
    );

    return usePart(
      "div",
      "pickup-picker-item",
      cn(
        "relative isolate flex min-w-0 scroll-my-2 items-start border-border not-first:border-t transition-colors duration-150 motion-reduce:transition-none",
        isSmall ? "gap-2.5 p-3 text-sm/5" : "gap-3 p-4 text-[0.9375rem]/6",
        lifted,
        // A band at the start, so that the choice is found without its colour.
        "before:absolute before:inset-y-0 before:start-0 before:w-0.75 has-[>[data-checked]]:before:bg-primary forced-colors:has-[>[data-checked]]:before:bg-[Highlight]",
        "has-[>[data-checked]]:bg-[color-mix(in_oklab,var(--primary)_8%,var(--background))]",
        "[@media(hover:hover)]:[&:where(:hover:not(:has(>:is([data-checked],[data-disabled],[data-readonly]))))]:bg-muted/50",
      ),
      {
        ...props,
        children: (
          <>
            {/* In a Field, each place would take its id. */}
            <BaseField.Root render={contentsOnly}>
              <RadioGroupItem
                value={place.id}
                disabled={!isFree || undefined}
                aria-labelledby={`${id}-name ${id}-distance ${id}-hours ${id}-stock`}
                aria-describedby={`${id}-address ${id}-note`}
                className={cn(
                  "after:absolute after:inset-0 after:z-1",
                  isSmall ? "mt-0.5" : "mt-1",
                )}
              />
            </BaseField.Root>
            <OpeningHoursScope hours={hours} words={words} {...{ locale, hourCycle, now, size }}>
              {isKept && (
                <span data-slot="pickup-picker-kept" className="font-medium text-primary text-xs/4">
                  {words.kept}
                </span>
              )}
              <div data-slot="pickup-picker-head" className="flex items-baseline gap-3">
                <span
                  id={`${id}-name`}
                  data-slot="pickup-picker-name"
                  className={cn(
                    "wrap-anywhere min-w-0 flex-1 font-medium",
                    !isFree && "text-muted-foreground",
                  )}
                >
                  <bdi>{name}</bdi>
                  <span data-slot="pickup-picker-pause" className="sr-only">
                    ,
                  </span>
                </span>
                {distance != null && (
                  <span
                    id={`${id}-distance`}
                    data-slot="pickup-picker-distance"
                    className={cn(
                      "relative shrink-0 text-muted-foreground tabular-nums",
                      isSmall ? "text-xs/4" : "text-sm/5",
                    )}
                  >
                    <bdi aria-hidden="true" suppressHydrationWarning>
                      {writeDistance(distance, units, locale, "short")}
                    </bdi>
                    <span
                      data-slot="pickup-picker-distance-words"
                      className="sr-only"
                      suppressHydrationWarning
                    >
                      {writeDistance(distance, units, locale, "long")},
                    </span>
                  </span>
                )}
              </div>
              {address && <PlaceAddress place={place} id={`${id}-address`} />}
              {(hours || stock || readyAt) && facts}
              {note != null && (
                <span
                  id={`${id}-note`}
                  data-slot="pickup-picker-note"
                  className={cn("text-muted-foreground", isSmall ? "text-xs/4" : "text-sm/5")}
                >
                  {note}
                </span>
              )}
              {hours && (
                <CollapsibleContent className="relative z-2">
                  <div data-slot="pickup-picker-hours" className="pt-1">
                    <OpeningHoursTable />
                  </div>
                </CollapsibleContent>
              )}
              {children}
            </OpeningHoursScope>
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      {
        "data-place": place.id,
        // The arrows of the radio group would choose another place from a button or a field in here.
        onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
          const isRadio = (event.target as Element).matches("[data-slot=radio-group-item]");
          if (event.key.startsWith("Arrow") && !isRadio) event.stopPropagation();
        },
      },
    );
  },
);

/** The column of a row. With hours, it is also where they are known and where they fold open. */
function OpeningHoursScope({
  hours,
  words,
  children,
  ...settings
}: Pick<OpeningHoursProps, "locale" | "hourCycle" | "now" | "size" | "children"> & {
  hours: WeeklyHours | undefined;
  words: PickupPickerLabels;
}) {
  const column = "flex min-w-0 max-w-none flex-1 flex-col items-stretch gap-1";
  if (!hours)
    return (
      <div data-slot="pickup-picker-place" className={column}>
        {children}
      </div>
    );
  return (
    <OpeningHours
      hours={hours}
      labels={{
        open: (time, day) => `Open until ${day ? `${day} ` : ""}${time}`,
        ...words.openingHours,
      }}
      {...settings}
      render={<Collapsible />}
      className={column}
    >
      {children}
    </OpeningHours>
  );
}

export interface PickupPickerListOwnProps {
  /** How many places it shows until somebody asks for all. Default `20`. */
  limit?: number | undefined;
  /** Draws a place, when you add something to it. Default: a PickupPickerItem. */
  children?: ((place: PickupPlace) => ReactNode) | undefined;
}

export type PickupPickerListProps = PickupPickerListOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof PickupPickerListOwnProps | "defaultValue">;

/** Scrolls the list as far as the row needs, and never the page. */
function bringIntoSight(list: HTMLElement, row: Element) {
  const outer = list.getBoundingClientRect();
  const inner = row.getBoundingClientRect();
  if (inner.top < outer.top) list.scrollTop -= outer.top - inner.top;
  else if (inner.bottom > outer.bottom)
    list.scrollTop += Math.min(inner.bottom - outer.bottom, inner.top - outer.top);
}

/** The places as one choice, and what stands there while there are none. */
export const PickupPickerList = forwardRef<HTMLDivElement, PickupPickerListProps>(
  function PickupPickerList({ limit = 20, children, className, ...props }, forwardedRef) {
    const shared = usePickupPicker("PickupPickerList");
    const { places, chosen, value, choose, phase, asked, retry, size, words, group, view } = shared;
    const [allOf, setAllOf] = useState<number | null>(null);
    const list = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(list, forwardedRef);

    // While it loads, the old places aren't those of the new town. The chosen one stays in sight.
    const listed = phase === "ready" ? places : [];
    const isAll = allOf === asked || listed.length <= limit;
    const shown = isAll ? listed : listed.slice(0, limit);
    const isListed = listed.some(({ id }) => id === chosen?.id);
    const rows = [
      ...(chosen && !isListed ? [chosen] : []),
      ...shown,
      ...(chosen && isListed && !shown.some(({ id }) => id === chosen.id) ? [chosen] : []),
    ];

    // The button goes, and the first of the new places takes the focus from it.
    const focusNext = useRef(false);
    useEffect(() => {
      if (!isAll || !focusNext.current) return;
      focusNext.current = false;
      const next = list.current?.querySelectorAll<HTMLElement>("[data-slot=pickup-picker-item]");
      const radio = [...(next ?? [])]
        .slice(limit)
        .map((row) => row.querySelector<HTMLElement>("[data-slot=radio-group-item]"))
        .find((each) => each && !each.hasAttribute("data-disabled"));
      radio?.focus();
    }, [isAll, limit]);

    // A place that is chosen on the map comes into sight here, and the focus stays on the map.
    useIsomorphicLayoutEffect(() => {
      const row = list.current?.querySelector(
        "[data-slot=pickup-picker-item]:has(>[data-checked])",
      );
      if (list.current && row) bringIntoSight(list.current, row);
    }, [value]);

    const message = "px-4 py-8 text-center text-muted-foreground text-sm/5 text-balance";
    return (
      <div
        ref={ref}
        data-slot="pickup-picker-list"
        {...props}
        className={cn(
          "relative min-w-0 overflow-hidden rounded-lg border border-border bg-background",
          // Beside a map it is as high as that, and scrolls in itself.
          "@2xl:group-has-[[data-slot=pickup-picker-map]]/pickup-picker:max-h-(--glowyx-pickup-picker-height,28rem)",
          // Rows that load can't take the focus, so there is nothing yet to scroll to.
          rows.length > 0 &&
            "@2xl:group-has-[[data-slot=pickup-picker-map]]/pickup-picker:overflow-y-auto",
          view === "map" && "@max-2xl:hidden",
          className,
        )}
      >
        <RadioGroup<string | null>
          aria-label={words.list}
          aria-busy={phase === "loading" || undefined}
          {...group}
          value={value}
          onValueChange={choose}
          className="gap-0"
        >
          {rows.map((place) => (
            <PlaceRow key={place.id} place={place}>
              {children}
            </PlaceRow>
          ))}
        </RadioGroup>
        {phase === "loading" && (
          <div
            data-slot="pickup-picker-loading"
            className={cn(rows.length > 0 && "border-border border-t")}
          >
            {[0, 1, 2].map((row) => (
              <div
                key={row}
                data-slot="pickup-picker-loading-row"
                className={cn(
                  "flex gap-3 border-border not-first:border-t",
                  size === "sm" ? "p-3" : "p-4",
                )}
              >
                <Skeleton className="mt-1 size-4 rounded-full" />
                <div
                  data-slot="pickup-picker-loading-text"
                  className="flex flex-1 flex-col gap-2 py-1"
                >
                  <Skeleton className="h-4 w-2/5" />
                  <Skeleton className="h-3 w-3/5" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        )}
        {phase === "error" && (
          <div
            data-slot="pickup-picker-failed"
            className={cn(
              "flex flex-col items-center gap-3 px-4 py-8",
              rows.length > 0 && "border-border border-t",
            )}
          >
            <InlineMessage tone="error">{words.failed}</InlineMessage>
            {retry && (
              <Button variant="outline" size="sm" onClick={retry}>
                {words.retry}
              </Button>
            )}
          </div>
        )}
        {(phase === "none" || phase === "start") && (
          <p
            data-slot="pickup-picker-empty"
            className={cn(message, rows.length > 0 && "border-border border-t")}
          >
            {words[phase]}
          </p>
        )}
        {!isAll && (
          <div data-slot="pickup-picker-more" className="border-border border-t p-2">
            <Button
              variant="ghost"
              size={size}
              className="w-full"
              onClick={() => {
                focusNext.current = true;
                setAllOf(asked);
              }}
            >
              {words.showAll(listed.length)}
            </Button>
          </div>
        )}
      </div>
    );
  },
);

function PlaceRow({
  place,
  children,
}: {
  place: PickupPlace;
  children: PickupPickerListProps["children"];
}) {
  return children ? children(place) : <PickupPickerItem place={place} />;
}

export interface PickupPickerMapState {
  /** The places that were found. */
  places: readonly PickupPlace[];
  /** The `id` of the chosen one. */
  value: string | null;
  /** Chooses one, such as when its pin is pressed. One that can't be chosen in the list can't be here. */
  onValueChange: (value: string | null) => void;
}

export interface PickupPickerMapOwnProps {
  /** Draws your map. A place without a `position` has no pin. */
  children: (map: PickupPickerMapState) => ReactNode;
}

export type PickupPickerMapProps = PickupPickerMapOwnProps &
  Omit<ComponentPropsWithoutRef<"section">, "children">;

/**
 * Room for a map of your own. It stands beside the list, and on a narrow page people switch between
 * the two. The list says all that the map does, so nobody needs the map.
 */
export const PickupPickerMap = forwardRef<HTMLElement, PickupPickerMapProps>(
  function PickupPickerMap({ children, className, ...props }, ref) {
    const { places, phase, chosen, value, choose, group, words, size, view, setView } =
      usePickupPicker("PickupPickerMap");
    const end = useRef<HTMLSpanElement>(null);
    // Without a map there is nothing to switch back from.
    const show = useRef(setView);
    useEffect(() => () => show.current("list"), []);
    const isSmall = size === "sm";

    return (
      <>
        {/* A Field of its own, or one around the picker would send "list" as the chosen place. */}
        <Field className="-order-1 min-w-0 @2xl:hidden">
          <SegmentedControl
            aria-label={`${words.showList}, ${words.map}`}
            size={size}
            fullWidth
            value={view}
            onValueChange={(next) => setView(String(next))}
          >
            <SegmentedControlItem value="list">{words.showList}</SegmentedControlItem>
            <SegmentedControlItem value="map">{words.map}</SegmentedControlItem>
          </SegmentedControl>
        </Field>
        <section
          ref={ref}
          aria-label={words.map}
          data-slot="pickup-picker-map"
          {...props}
          className={cn(
            "relative flex min-w-0 flex-col gap-3 @2xl:col-start-2 @2xl:row-span-2 @2xl:row-start-1",
            view === "list" && "@max-2xl:hidden",
            className,
          )}
        >
          <Button
            size="sm"
            variant="secondary"
            onClick={() => end.current?.focus()}
            className="absolute start-2 top-2 z-10 not-focus-visible:sr-only"
          >
            {words.skipMap}
          </Button>
          <div
            data-slot="pickup-picker-canvas"
            className="relative isolate h-(--glowyx-pickup-picker-height,28rem) min-h-0 overflow-hidden rounded-lg border border-border bg-muted @2xl:h-full @2xl:min-h-(--glowyx-pickup-picker-height,28rem)"
          >
            {children({
              places: phase === "ready" ? places : [],
              value,
              onValueChange: (next) => {
                const place = places.find(({ id }) => id === next);
                // As in the list: the pin of a place without stock is there, and chooses nothing.
                if (group.disabled || group.readOnly || (place && !canCollect(place))) return;
                choose(next);
              },
            })}
          </div>
          <span ref={end} tabIndex={-1} data-slot="pickup-picker-map-end" className="sr-only" />
          {/* Where the list is hidden, a pin alone wouldn't say what was chosen. */}
          {chosen && (
            <div
              data-slot="pickup-picker-chosen"
              className={cn(
                "flex min-w-0 flex-col gap-1 rounded-lg border border-border bg-background p-4 @2xl:hidden",
                isSmall ? "text-sm/5" : "text-[0.9375rem]/6",
              )}
            >
              <span data-slot="pickup-picker-chosen-name" className="wrap-anywhere font-medium">
                <bdi>{chosen.name}</bdi>
              </span>
              <PlaceAddress place={chosen} />
              <Stock place={chosen} />
            </div>
          )}
        </section>
      </>
    );
  },
);
