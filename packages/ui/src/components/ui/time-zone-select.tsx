"use client";

import type { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { forwardRef, useCallback, useMemo, useState } from "react";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useNow } from "../../hooks/use-now.js";
import { formatTimeOfDay, type HourCycle } from "../../lib/date-format.js";
import { localeOf } from "../../lib/date-utils.js";
import { matchScore } from "../../lib/match-score.js";
import {
  epochOf,
  type InstantLike,
  isSameTimeZone,
  localTimeZone,
  type TimeZoneId,
  timeZoneLabel,
  timeZoneOffset,
  timeZones,
} from "../../lib/time-zone.js";
import {
  otherNames,
  renamedZones,
  zoneCountries,
  zoneShortNames,
} from "../../lib/time-zone-select-data.js";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  type ComboboxInputProps,
  ComboboxItem,
  ComboboxList,
} from "./combobox.js";

export interface TimeZoneOption {
  /** The zone's id of today: "Asia/Kolkata", also where the browser still lists "Asia/Calcutta". */
  value: TimeZoneId;
  /** "New York". From the id, so it is in English in every language. */
  city: string;
  /** "United States", in the reader's language. Empty for UTC. */
  country: string;
  /** "Eastern Time", in the reader's language. Empty where the language has no name for it. */
  name: string;
  /** How many minutes its clocks are ahead of UTC at that moment. */
  offset: number;
  /** The same in words: "GMT−5". */
  offsetLabel: string;
  /** Whether it is the reader's own. */
  local: boolean;
}

export interface TimeZoneGroup {
  /** "Europe", in the reader's language. Empty for a list that needs no heads. */
  label: string;
  items: TimeZoneOption[];
}

/** The words that the browser doesn't know. */
export interface TimeZoneSelectLabels {
  /** The head above the pinned zones. Default "Suggested". */
  suggested: string;
  /** Said of the reader's own zone. Default "Your time zone". */
  local: string;
  /** Shown when nothing matches. Default "No time zone found." */
  empty: string;
  /** What the field shows for a value that is no zone here. Default "Mars/Olympus (unknown)". */
  unknown: (value: string) => string;
  /** The city of a zone, to translate it: it gets the id and the English name. */
  city: (zone: TimeZoneId, city: string) => string;
  /** The heads of the parts of the world. Default "Americas", "Europe", "Africa", "Asia", "Oceania" and "Antarctica". */
  americas: string;
  europe: string;
  africa: string;
  asia: string;
  oceania: string;
  antarctica: string;
}

export interface TimeZoneGroupsOptions {
  /** The zones to list. Default: all that the browser knows, and UTC. */
  zones?: readonly TimeZoneId[] | undefined;
  /** Those that stand first, `"local"` for the reader's own. Default `["local", "UTC"]`. */
  pinned?: readonly (TimeZoneId | "local")[] | undefined;
  /** The moment whose offsets count: an ISO text with its zone, milliseconds or a Date. Default: now. */
  at?: InstantLike | undefined;
  /** The language of countries and names. Default: the environment's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** Your own words. */
  labels?: Partial<TimeZoneSelectLabels> | undefined;
}

const english: TimeZoneSelectLabels = {
  suggested: "Suggested",
  local: "Your time zone",
  empty: "No time zone found.",
  unknown: (value) => `${value} (unknown)`,
  city: (_, city) => city,
  americas: "Americas",
  europe: "Europe",
  africa: "Africa",
  asia: "Asia",
  oceania: "Oceania",
  antarctica: "Antarctica",
};

const suggested = ["local", "UTC"] as const;
const MINUTE = 60_000;
/** Clocks change at a quarter of an hour in UTC, so offsets hold for that long. */
const QUARTER = 15 * MINUTE;
/** A list this short is seen at a glance and has no heads. */
const FEW = 12;

/** The parts of the world, from west to east. Intl has names for them, but Chrome leaves those out. */
const continents = ["americas", "europe", "africa", "asia", "oceania", "antarctica"] as const;
type Continent = (typeof continents)[number];
const areas: Record<string, Continent> = {
  America: "americas",
  Arctic: "europe",
  Atlantic: "europe",
  Europe: "europe",
  Africa: "africa",
  Indian: "africa",
  Asia: "asia",
  Australia: "oceania",
  Pacific: "oceania",
};
/** Countries whose islands people look for elsewhere than in the ocean of their id. */
const elsewhere: Record<string, Continent> = {
  ...{ BM: "americas", CL: "americas", EC: "americas", FK: "americas", GS: "americas" },
  ...{ CV: "africa", SH: "africa", IO: "asia", MV: "asia", CC: "oceania", CX: "oceania" },
  TF: "antarctica",
};

/** Names that an id can't hold, or not in full. */
const cities: Record<string, string> = {
  "America/Sao_Paulo": "São Paulo",
  "America/St_Johns": "St. John’s",
  "Antarctica/DumontDUrville": "Dumont d’Urville",
  "Atlantic/Canary": "Canary Islands",
  "Pacific/Easter": "Easter Island",
  "Pacific/Galapagos": "Galápagos",
};

/** An old browser may only know "Europe/Kiev": its country and its city go by the new name. */
const modern = (zone: TimeZoneId) => renamedZones.get(zone) ?? zone;
const countryOf = (zone: TimeZoneId) => zoneCountries.get(modern(zone));

function cityOf(id: TimeZoneId): string {
  const zone = modern(id);
  const [first = "", middle = "", last] = zone.replaceAll("_", " ").split("/");
  if (cities[zone]) return cities[zone];
  // "America/Indiana/Knox" is a town that few outside Indiana know.
  if (last) return middle === "Argentina" ? last : `${last}, ${middle}`;
  // "Etc/GMT+5" is no city: there the id says more.
  return zoneCountries.has(zone) ? middle : middle ? zone : first;
}

let ownList: ReadonlySet<TimeZoneId> | undefined;

function isKnown(zone: TimeZoneId): boolean {
  // Trying each would cost as much as the whole list. What isn't on the browser's own list may be a
  // new name for one that is, or a zone that is newer than the browser.
  ownList ??= new Set(timeZones());
  if (ownList.has(zone)) return true;
  try {
    return Boolean(zone && new Intl.DateTimeFormat("en", { timeZone: zone }));
  } catch {
    return false;
  }
}

const currentIds = new Map<TimeZoneId, TimeZoneId>();

/** Today's id of a zone, or the one given where the browser is older than the new name. */
function currentId(zone: TimeZoneId): TimeZoneId {
  const kept = currentIds.get(zone);
  if (kept) return kept;
  const renamed = renamedZones.get(zone);
  const id = renamed && isKnown(renamed) ? renamed : zone;
  currentIds.set(zone, id);
  return id;
}

const listed = new Map<TimeZoneId, TimeZoneId>();

/** The id under which a zone is in the list: "America/New_York" for "US/Eastern". */
function listedId(zone: TimeZoneId): TimeZoneId {
  const kept = listed.get(zone);
  if (kept) return kept;
  let id = currentId(zone);
  if (!zoneCountries.has(id) && id !== "UTC" && isKnown(zone)) {
    const { timeZone } = new Intl.DateTimeFormat("en", { timeZone: zone }).resolvedOptions();
    const other = currentId(timeZone);
    id = zoneCountries.has(other)
      ? other
      : // Newer browsers keep the name they are given, and have to be asked for each.
        (["UTC", ...zoneCountries.keys()].find(
          (one) => isKnown(one) && isSameTimeZone(one, zone),
        ) ?? id);
  }
  listed.set(zone, id);
  return id;
}

/** "GMT", or "UTC" in French. Some engines write "GMT+0" for it. */
const zeroOf = (at: number, locale: Intl.LocalesArgument) =>
  timeZoneLabel(at, "UTC", locale).replace(/\s*[+\-−]?\p{Nd}.*$/u, "");

/** "GMT−5", with the sign that screen readers call minus. */
function offsetText(offset: number, zero: string): string {
  if (offset === 0) return zero;
  const minutes = Math.abs(Math.round(offset));
  const rest = minutes % 60;
  const time = `${Math.floor(minutes / 60)}${rest ? `:${String(rest).padStart(2, "0")}` : ""}`;
  return `${zero}${offset < 0 ? "−" : "+"}${time}`;
}

/**
 * A zone's offset and its name. From one formatter, not from timeZoneOffset and timeZoneLabel: each
 * of those makes one of its own, which for 400 zones is time that people would wait.
 */
function readZone(zone: TimeZoneId, at: number, locale: Intl.LocalesArgument) {
  const parts: Record<string, string> = {};
  const format = new Intl.DateTimeFormat(locale, {
    timeZone: zone,
    calendar: "gregory",
    numberingSystem: "latn",
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "longGeneric",
  });
  for (const { type, value } of format.formatToParts(at)) parts[type] = value;
  const number = (part: string) => Number(parts[part]);
  const wall = Date.UTC(
    number("year"),
    number("month") - 1,
    number("day"),
    number("hour"),
    number("minute"),
  );
  const name = parts.timeZoneName ?? "";
  return {
    offset: (wall - Math.floor(at / MINUTE) * MINUTE) / MINUTE,
    // Where the language has no name, Intl writes the offset, which stands there already.
    name: /\d/.test(name) ? "" : name,
  };
}

/**
 * The time zones as TimeZoneSelect lists them: the pinned ones, then those of each part of the world
 * by their offset and city. For a list or a table of your own.
 */
export function timeZoneGroups(options: TimeZoneGroupsOptions = {}): TimeZoneGroup[] {
  const { zones, pinned = suggested, at = Date.now(), locale, labels } = options;
  const words = { ...english, ...labels };
  const moment = epochOf(at);
  const zero = zeroOf(moment, locale);
  const regions = new Intl.DisplayNames(locale, { type: "region" });
  const local = listedId(localTimeZone());

  const all = new Map<TimeZoneId, TimeZoneOption>();
  for (const zone of new Set((zones ?? timeZones()).map(currentId))) {
    // A zone of your own list that this browser doesn't know yet can't be shown.
    if (!isKnown(zone)) continue;
    const country = countryOf(zone);
    const { offset, name } = readZone(zone, moment, locale);
    all.set(zone, {
      value: zone,
      city: words.city(zone, cityOf(zone)),
      country: country ? (regions.of(country) ?? country) : "",
      name: zone === "UTC" ? timeZoneLabel(moment, zone, locale, "long") : name,
      offset,
      offsetLabel: offsetText(offset, zero),
      local: zone === local,
    });
  }

  const first: TimeZoneOption[] = [];
  for (const pin of pinned) {
    const zone = pin === "local" ? local : currentId(pin);
    const option = all.get(zone);
    if (option) first.push(option);
    all.delete(zone);
  }
  const { compare } = new Intl.Collator(locale);
  const rest = [...all.values()].sort((a, b) => a.offset - b.offset || compare(a.city, b.city));
  if (first.length + rest.length <= FEW) return [{ label: "", items: [...first, ...rest] }];

  const groups = [{ label: words.suggested, items: first }];
  for (const continent of continents) {
    const items = rest.filter(({ value }) => {
      const [area = ""] = value.split("/");
      return (elsewhere[countryOf(value) ?? ""] ?? areas[area] ?? "antarctica") === continent;
    });
    groups.push({ label: words[continent], items });
  }
  return groups.filter(({ items }) => items.length > 0);
}

/** The offsets that "-5", "GMT+1" or "5:30" mean, from the first up to, but not with, the last. */
function offsetsOf(query: string): [from: number, to: number] | undefined {
  const [, prefix, sign, hours, minutes] =
    /^(utc|gmt)?\s*(?:([+\-−–])\s*)?(\d{1,2})(?:[:.]?(\d\d))?$/i.exec(query) ?? [];
  if (!hours || !(prefix || sign || minutes)) return undefined;
  const from = (Number(hours) * 60 + Number(minutes ?? 0)) * (sign && sign !== "+" ? -1 : 1);
  return minutes ? [from, from + 1] : from < 0 ? [from - 59, from + 1] : [from, from + 60];
}

interface Entry {
  option: TimeZoneOption;
  words: string[];
  /** The place among the zones that people mean first. */
  rank: number;
}

/** What each zone is found by. A zone shares the short names of the first one with the same long name. */
function indexOf(
  options: readonly TimeZoneOption[],
  getSearchTerms: ((zone: TimeZoneId) => readonly string[]) | undefined,
): Entry[] {
  const leaders = [...zoneShortNames.keys()];
  const byValue = new Map(options.map((option) => [option.value, option]));
  const shared = new Map<string, readonly string[]>();
  for (const [zone, names] of zoneShortNames) {
    const name = byValue.get(zone)?.name;
    if (name && !shared.has(name)) shared.set(name, names);
  }
  return options.map((option) => {
    const { value, country, name } = option;
    const rank = leaders.indexOf(value);
    const short = zoneShortNames.get(value) ?? shared.get(name) ?? [];
    return {
      option,
      words: [
        country,
        name,
        value.replaceAll("_", " "),
        ...short,
        ...(otherNames.get(value) ?? []),
        ...(countryOf(value) === "US" ? ["USA"] : []),
        ...(getSearchTerms?.(value) ?? []),
      ],
      rank: rank < 0 ? leaders.length : rank,
    };
  });
}

/** What fits best comes first, and of two that fit alike the one that more people mean. */
function search(index: readonly Entry[], typed: string, locale: Intl.LocalesArgument) {
  // Of "Tokyo (GMT+9)" with its end deleted, the city counts.
  const query = typed.split("(")[0]?.trimEnd() || typed;
  const range = offsetsOf(query);
  if (range) {
    const [from, to] = range;
    return index
      .filter(({ option }) => option.offset >= from && option.offset < to)
      .sort((a, b) => Math.abs(a.option.offset) - Math.abs(b.option.offset) || a.rank - b.rank)
      .map(({ option }) => option);
  }
  const { compare } = new Intl.Collator(localeOf(locale), { usage: "search", sensitivity: "base" });
  const found = index.flatMap((entry) => {
    const match = matchScore(entry.option.city, query, entry.words);
    if (!match) return [];
    // "India" is the country, before the towns that begin like it.
    const named = entry.words.some((word) => compare(word, query) === 0);
    return { ...entry, score: named ? Math.max(match.score, 950) : match.score };
  });
  // "est" is in "West" too: a part inside a word counts only when no word begins with it.
  const good = found.filter(({ score }) => score >= 650);
  return (good.length > 0 ? good : found)
    .sort((a, b) => b.score - a.score || a.rank - b.rank)
    .map(({ option }) => option);
}

export interface TimeZoneSelectOwnProps extends Pick<BaseCombobox.Portal.Props, "container"> {
  /** The id of the chosen zone, such as "Europe/London", or `null`. An old id is given back as it is. */
  value?: TimeZoneId | null | undefined;
  /** The zone at the start, and after a form's reset. */
  defaultValue?: TimeZoneId | null | undefined;
  /** Runs with the id of the chosen zone, or with `null` when the choice is cleared. */
  onValueChange?:
    | ((value: TimeZoneId | null, details: BaseCombobox.Root.ChangeEventDetails) => void)
    | undefined;
  /** The zones to choose from. Default: all that the browser knows, and UTC. */
  zones?: readonly TimeZoneId[] | undefined;
  /** Those that stand first, `"local"` for the reader's own. Default `["local", "UTC"]`. */
  pinned?: readonly (TimeZoneId | "local")[] | undefined;
  /**
   * The moment whose offsets and times are shown: a meeting's, since offsets change with the seasons.
   * An ISO text with its zone, milliseconds or a Date. Default: now.
   */
  at?: InstantLike | undefined;
  /** Shows what time it is there. Default `true`. */
  showTime?: boolean | undefined;
  /** How a zone stands in the list: with its country and name below the city, or beside it. Default `"two-lines"`. */
  rows?: "two-lines" | "one-line" | undefined;
  /** Other words to find a zone by, such as the names of your offices there. */
  getSearchTerms?: ((zone: TimeZoneId) => readonly string[]) | undefined;
  /** The language of countries, names and times. Default: the reader's own, or what a DateSettingsProvider says. */
  locale?: Intl.LocalesArgument | undefined;
  /** 12 for AM and PM, or 24. Default: the locale's. */
  hourCycle?: HourCycle | undefined;
  /** Your own words for those that the browser doesn't know. */
  labels?: Partial<TimeZoneSelectLabels> | undefined;
  /** The name the id is submitted under. */
  name?: string | undefined;
  /** The id of the form it belongs to, when it stands outside. */
  form?: string | undefined;
  /** Whether a zone must be chosen before the form is submitted. Default `false`. */
  required?: boolean | undefined;
  /** Whether the choice is fixed. A form still submits it. Default `false`. */
  readOnly?: boolean | undefined;
  /** Whether it is out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** Whether the list is open. Use with `onOpenChange`. */
  open?: boolean | undefined;
  /** Whether the list is open at the start. Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Runs when the list opens or closes. */
  onOpenChange?:
    | ((open: boolean, details: BaseCombobox.Root.ChangeEventDetails) => void)
    | undefined;
}

export type TimeZoneSelectProps = TimeZoneSelectOwnProps &
  Omit<ComboboxInputProps, keyof TimeZoneSelectOwnProps>;

/** A value that isn't from the list: only its id counts. */
const optionFor = (value: TimeZoneId | null | undefined): TimeZoneOption | null | undefined =>
  value
    ? { value, city: "", country: "", name: "", offset: 0, offsetLabel: "", local: false }
    : value === ""
      ? null
      : (value as null | undefined);

const isSameOption = (a: TimeZoneOption, b: TimeZoneOption) =>
  a.value === b.value || listedId(a.value) === listedId(b.value);
const idOf = (option: TimeZoneOption) => option.value;

/**
 * A field that finds a time zone by city, country, short name or offset. The ref and every prop that
 * isn't its own go to the input; `className` styles the frame around it.
 */
export const TimeZoneSelect = forwardRef<HTMLInputElement, TimeZoneSelectProps>(
  function TimeZoneSelect(
    {
      value,
      defaultValue,
      onValueChange,
      zones,
      pinned,
      at,
      showTime = true,
      rows = "two-lines",
      getSearchTerms,
      locale: ownLocale,
      hourCycle: ownHourCycle,
      labels,
      name,
      form,
      required,
      readOnly,
      disabled,
      open,
      defaultOpen,
      onOpenChange,
      container,
      placeholder = "Search a city or country",
      onFocus,
      onClick,
      ...props
    },
    ref,
  ) {
    const settings = useDateSettings({ locale: ownLocale, hourCycle: ownHourCycle });
    const { locale, hourCycle } = settings;
    const [isOpen, setIsOpen] = useState(Boolean(defaultOpen));
    // The list is made when somebody is about to open it, and kept from then on.
    const [wanted, setWanted] = useState(Boolean(defaultOpen || open));
    const [typed, setTyped] = useState("");
    // The times in the rows go on while the list is open, and nothing ticks while it is closed.
    const now = useNow({ now: settings.now, paused: at !== undefined || !(open ?? isOpen) });
    const moment = at === undefined ? now : epochOf(at);
    const slot = moment === null ? null : Math.floor(moment / QUARTER) * QUARTER;

    // Written in the render, lists and words are other ones each time.
    const zoneKey = zones?.join(" ");
    const pinKey = pinned?.join(" ");
    // biome-ignore lint/correctness/useExhaustiveDependencies: the lists by what is in them; the words count when the list is made
    const groups = useMemo(
      () =>
        wanted && slot !== null ? timeZoneGroups({ zones, pinned, at: slot, locale, labels }) : [],
      // eslint-disable-next-line -- what it depends on is chosen on purpose
      [wanted, slot, locale, zoneKey, pinKey],
    );
    // biome-ignore lint/correctness/useExhaustiveDependencies: getSearchTerms may be written in the render
    const index = useMemo(() => {
      let made: Entry[] | undefined;
      return () => {
        made ??= indexOf(
          groups.flatMap(({ items }) => items),
          getSearchTerms,
        );
        return made;
      };
      // eslint-disable-next-line -- what it depends on is chosen on purpose
    }, [groups]);
    const results = useMemo(() => {
      if (!typed) return undefined;
      const items = search(index(), typed, locale);
      return items.length > 0 ? [{ label: "", items }] : [];
    }, [index, typed, locale]);

    const byId = useMemo(
      () => new Map(groups.flatMap(({ items }) => items.map((item) => [item.value, item]))),
      [groups],
    );

    const words = { ...english, ...labels };
    const labelOf = useCallback(
      ({ value }: TimeZoneOption) => {
        const zone = listedId(value);
        if (!isKnown(zone)) return (labels?.unknown ?? english.unknown)(value);
        const city = (labels?.city ?? english.city)(zone, cityOf(zone));
        // The server's clock would write an offset that the reader's may not agree with.
        if (slot === null) return city;
        const offset = byId.get(zone)?.offset ?? timeZoneOffset(slot, zone);
        return `${city} (${offsetText(offset, zeroOf(slot, locale))})`;
      },
      [byId, slot, locale, labels?.unknown, labels?.city],
    );

    const chosen = useMemo(() => optionFor(value), [value]);
    const initial = useMemo(() => optionFor(defaultValue), [defaultValue]);
    const shown = results ?? groups;
    let position = 0;

    const row = (option: TimeZoneOption) => {
      const time =
        showTime && moment !== null
          ? formatTimeOfDay(new Date(moment + option.offset * MINUTE).toISOString().slice(0, 16), {
              locale,
              hourCycle,
            })
          : "";
      // "Singapore, Singapore, Singapore Time" would say one thing three times.
      const { city, country, name } = option;
      const about = [
        option.local ? words.local : "",
        country === city ? "" : country,
        country && name.includes(country) ? "" : name,
      ].filter(Boolean);
      return (
        <ComboboxItem
          key={option.value}
          value={option}
          index={position++}
          className={
            rows === "one-line"
              ? "flex-wrap gap-y-0 [contain-intrinsic-block-size:auto_2rem] [content-visibility:auto]"
              : "flex-wrap gap-y-0 [contain-intrinsic-block-size:auto_3rem] [content-visibility:auto]"
          }
        >
          {rows === "one-line" ? (
            <>
              <span
                data-slot="time-zone-select-place"
                className="flex min-w-24 flex-1 flex-wrap items-baseline gap-x-2"
              >
                <span>{city}</span>
                {about[0] ? (
                  <span
                    data-slot="time-zone-select-about"
                    className="text-muted-foreground text-xs"
                  >
                    {about[0]}
                  </span>
                ) : null}
              </span>
              <span
                data-slot="time-zone-select-time"
                className="flex gap-2 whitespace-nowrap tabular-nums"
              >
                <span
                  data-slot="time-zone-select-offset"
                  dir="ltr"
                  className="text-muted-foreground"
                >
                  {option.offsetLabel}
                </span>{" "}
                <bdi data-slot="time-zone-select-clock">{time}</bdi>
              </span>
            </>
          ) : (
            <>
              <span data-slot="time-zone-select-place" className="min-w-24 flex-1">
                {/* The space is for screen readers, which read the row as one text. */}
                {city}{" "}
                <span
                  data-slot="time-zone-select-about"
                  className="block text-muted-foreground text-xs"
                >
                  {about.join(", ")}
                </span>
              </span>
              <span
                data-slot="time-zone-select-time"
                className="whitespace-nowrap text-end tabular-nums"
              >
                <bdi data-slot="time-zone-select-clock">{time}</bdi>{" "}
                <span
                  data-slot="time-zone-select-offset"
                  dir="ltr"
                  className={time ? "block text-muted-foreground text-xs" : "text-muted-foreground"}
                >
                  {option.offsetLabel}
                </span>
              </span>
            </>
          )}
        </ComboboxItem>
      );
    };

    return (
      <Combobox<TimeZoneOption>
        items={groups}
        {...(results ? { filteredItems: results } : {})}
        {...(chosen === undefined ? {} : { value: chosen })}
        {...(initial === undefined ? {} : { defaultValue: initial })}
        onValueChange={(option, details) => onValueChange?.(option?.value ?? null, details)}
        itemToStringLabel={labelOf}
        itemToStringValue={idOf}
        isItemEqualToValue={isSameOption}
        onInputValueChange={(text, { reason }) => {
          if (reason === "input-change") setTyped(text.trim());
        }}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={(next, details) => {
          onOpenChange?.(next, details);
          if (details.isCanceled) return;
          setIsOpen(next);
          if (next) setWanted(true);
          if (next && details.reason !== "input-change") setTyped("");
        }}
        onOpenChangeComplete={(next) => {
          // Not before: the rows would change places while the list fades out.
          if (!next) setTyped("");
        }}
        name={name}
        form={form}
        required={required}
        readOnly={readOnly}
        disabled={disabled}
      >
        <ComboboxInput
          ref={ref}
          placeholder={placeholder}
          onFocus={(event) => {
            setWanted(true);
            onFocus?.(event);
          }}
          onClick={(event) => {
            onClick?.(event);
            // What is typed takes the place of the chosen zone, not a place behind its offset.
            if (!typed) event.currentTarget.select();
          }}
          {...props}
        />
        <ComboboxContent
          container={container}
          data-rows={rows}
          // The height cuts a row through its text, which says that the list goes on.
          className={
            rows === "one-line"
              ? "w-[max(var(--anchor-width),var(--glowyx-time-zone-select-popup-width,22.5rem))]"
              : "max-h-[min(var(--available-height),var(--glowyx-time-zone-select-list-height,21rem))] w-[max(var(--anchor-width),var(--glowyx-time-zone-select-popup-width,22.5rem))]"
          }
        >
          <ComboboxEmpty>{words.empty}</ComboboxEmpty>
          <ComboboxList>
            {shown.map(({ label, items }) =>
              label ? (
                <ComboboxGroup key={label}>
                  <ComboboxGroupLabel>{label}</ComboboxGroupLabel>
                  {items.map(row)}
                </ComboboxGroup>
              ) : (
                items.map(row)
              ),
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    );
  },
);
