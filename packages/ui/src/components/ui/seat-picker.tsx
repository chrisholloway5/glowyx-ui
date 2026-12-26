"use client";

// Left and right are meant as such here: a plan shows a room, which isn't turned round for another language.

import { cn } from "cn";
import {
  AccessibilityIcon,
  CheckIcon,
  MaximizeIcon,
  MinusIcon,
  PlusIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react";
import {
  type CSSProperties,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  memo,
  type ReactElement,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  type Ref,
  type RefObject,
  type SVGAttributes,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type MoneySettings, useMoney } from "../../hooks/use-money.js";
import { usePanZoom } from "../../hooks/use-pan-zoom.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { type MoneyAmount, sumMoney } from "../../lib/money.js";
import { observeSize } from "../../lib/observe-size.js";
import {
  type BestSeatsOptions,
  bestSeats,
  lonelySeats,
  nextSeat,
  type Seat,
  type SeatDirection,
  type SeatStatus,
} from "../../lib/seat-plan.js";
import { toneRing } from "../../lib/tone-styles.js";
import { FormValue, type FormValueField } from "./form-value.js";
import { IconButton } from "./icon-button.js";

export {
  type Seat,
  type SeatBlockOptions,
  type SeatStatus,
  seatBlock,
} from "../../lib/seat-plan.js";

/** A part of the hall, usually with a price of its own. */
export interface SeatPickerZone {
  /** What the seats have as their `zone`. */
  id: string;
  label: string;
  /** What a seat costs that has no `price` itself. */
  price?: MoneyAmount | undefined;
  /** Any CSS colour with 3:1 on the card. Default: the chart colours, one after the other. */
  color?: string | undefined;
}

/** Something in the hall that isn't a seat, such as a door. In seat widths, like the seats. */
export interface SeatPickerDecor {
  /** Its middle. */
  x: number;
  y: number;
  width: number;
  height: number;
  label?: string | undefined;
  /** An ellipse in place of a rectangle, for the ring of an arena. Default `false`. */
  round?: boolean | undefined;
}

export interface SeatPickerChange {
  /** Pressed, taken out, chosen by `best`, or let go because somebody else has taken it. */
  reason: "choose" | "remove" | "best" | "taken";
  /** The seats that were added, or taken out. */
  ids: readonly string[];
  event: Event | undefined;
}

export interface SeatPickerActions {
  /**
   * Chooses the best free seats in place of what is chosen: side by side, or split where there is no
   * other way. It says what it did, and returns the ids, or `null` when there aren't so many.
   */
  best: (count: number, options?: Omit<BestSeatsOptions, "together">) => string[] | null;
}

/** Seats of one row, for a sentence: "Row C, seats 4, 5". */
export interface SeatPickerPlace {
  row: string;
  numbers: readonly (number | string)[];
}

export interface SeatPickerLabels {
  /** The name of the plan without a Field or an `aria-label`. Default "Seats". */
  name: string;
  /** Default "Row F, seat 12", and "Row F, seats 12, 13" for more of them. */
  place: (place: SeatPickerPlace) => string;
  /** The name of a seat. Default "Row F, seat 12, Stalls, €45.00, free, limited view". */
  seat: (seat: {
    place: string;
    zone: string | undefined;
    price: string | undefined;
    status: string;
    note: string | undefined;
  }) => string;
  /** One word for each state. Default "free", "taken", "being booked", "not for sale", "chosen". */
  status: (status: SeatStatus | "chosen") => string;
  /** In the legend and in names. Default: the note as it is. */
  note: (note: string) => string;
  /** On a press on a seat that isn't free. Default "Row F, seat 12 is taken." */
  refused: (refused: { place: string; status: SeatStatus }) => string;
  /** On a press when `max` are chosen. */
  limit: (max: number) => string;
  /** When a chosen seat was taken by somebody else. `left` is how many are still chosen. */
  lost: (places: readonly string[], left: number) => string;
  /** With `noGaps`, when a free seat would be left alone. */
  lonely: (places: readonly string[]) => string;
  /** After `best`. `together` is false when they had to be split. */
  best: (best: { places: readonly string[]; count: number; together: boolean }) => string;
  /** After `best` when there are fewer free seats than that. */
  bestNone: (count: number) => string;
  /** While the seats are too small to press. Default "Press the plan to come closer." */
  closer: string;
  zoomIn: string;
  zoomOut: string;
  zoomFit: string;
  /** The name of the legend. Default "What the signs mean". */
  legend: string;
  /** The signs in the legend. Default "Your choice", "Taken" and "Being booked". */
  legendChosen: string;
  legendTaken: string;
  legendHeld: string;
  /** The head of the list. Default "Your seats". */
  list: string;
  /** Beside it. Default "2 of 4", and "2" without a `max`. */
  count: (count: number, max: number | undefined) => string;
  empty: string;
  /** The cross of a seat. Default "Remove Row F, seat 12". */
  remove: (place: string) => string;
  total: string;
}

const statusWords = {
  free: "free",
  taken: "taken",
  held: "being booked",
  blocked: "not for sale",
  chosen: "chosen",
};
const seats = (count: number) => `${count} ${count === 1 ? "seat" : "seats"}`;

const defaultLabels: SeatPickerLabels = {
  name: "Seats",
  place: ({ row, numbers }) =>
    `Row ${row}, ${numbers.length === 1 ? "seat" : "seats"} ${numbers.join(", ")}`,
  seat: ({ place, zone, price, status, note }) =>
    [place, zone, price, status, note].filter(Boolean).join(", "),
  status: (status) => statusWords[status],
  note: (note) => note,
  refused: ({ place, status }) =>
    `${place} is ${status === "held" ? "being booked by somebody else" : statusWords[status]}.`,
  limit: (max) => `That is all ${seats(max)}. Take one out to choose another.`,
  lost: (places, left) =>
    `Somebody else was quicker: ${places.join("; ")}.${left > 0 ? " Your other seats stay." : ""}`,
  lonely: (places) => `${places.join("; ")} would be left alone. Can you move along by one?`,
  best: ({ places, count, together }) =>
    together
      ? `Chosen for you: ${places.join("; ")}.`
      : `There are no ${seats(count)} side by side. The nearest are chosen: ${places.join("; ")}.`,
  bestNone: (count) =>
    count === 1 ? "There is no free seat here." : `There are no ${count} free seats here.`,
  closer: "Press the plan to come closer.",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  zoomFit: "Show the whole plan",
  legend: "What the signs mean",
  legendChosen: "Your choice",
  legendTaken: "Taken",
  legendHeld: "Being booked",
  list: "Your seats",
  count: (count, max) => (max === undefined ? String(count) : `${count} of ${max}`),
  empty: "No seats chosen yet.",
  remove: (place) => `Remove ${place}`,
  total: "Total",
};

/** A row of one zone, from the left. */
interface PlanRow {
  key: string;
  name: string;
  color: string;
  seats: readonly Seat[];
  /** Where its name stands: beside its ends, where there is room. */
  names: readonly { x: number; y: number }[];
}

interface Plan {
  seats: readonly Seat[];
  byId: ReadonlyMap<string, Seat>;
  rows: readonly PlanRow[];
  zones: ReadonlyMap<string, SeatPickerZone & { color: string }>;
}

function planOf(all: readonly Seat[], zones: readonly SeatPickerZone[]): Plan {
  const colored = new Map(
    zones.map((zone, i) => [
      zone.id,
      { ...zone, color: zone.color ?? `var(--chart-${(i % 5) + 1})` },
    ]),
  );
  const groups = new Map<string, Seat[]>();
  for (const seat of all) {
    const key = JSON.stringify([seat.zone, seat.row]);
    const group = groups.get(key);
    if (group) group.push(seat);
    else groups.set(key, [seat]);
  }
  /** Another seat, or the name of the row on the other side of an aisle, would be in its way. */
  const isFree = (x: number, y: number, room: number) =>
    !all.some((seat) => Math.abs(seat.y - y) < 0.8 && Math.abs(seat.x - x) < room);
  return {
    seats: all,
    byId: new Map(all.map((seat) => [seat.id, seat])),
    zones: colored,
    rows: [...groups].map(([key, group]) => {
      const seats = [...group].sort((a, b) => a.x - b.x || a.y - b.y);
      const [first, last] = [seats[0] as Seat, seats.at(-1) as Seat];
      const start = { x: first.x - 1, y: first.y };
      const end = { x: last.x + 1, y: last.y };
      return {
        key,
        name: first.row,
        color: colored.get(first.zone)?.color ?? "var(--chart-1)",
        seats,
        names: [
          ...(isFree(start.x, start.y, 0.9) ? [start] : []),
          // At the start of the next block stands its own.
          ...(isFree(end.x, end.y, 1.1) ? [end] : []),
        ],
      };
    }),
  };
}

type SeatShape = "round" | "square";

/** What the seats need: the same object while people choose, so that a press draws one seat again. */
interface PlanSettings {
  plan: Plan;
  words: SeatPickerLabels;
  shape: SeatShape;
  size: "sm" | "md";
  max: number | undefined;
  placeOf: (id: string) => string;
  /** The seats row by row, for a sentence. */
  placesOf: (ids: readonly string[]) => string[];
  priceOf: (seat: Seat) => MoneyAmount | undefined;
  write: (amount: MoneyAmount) => string;
  nameOf: (seat: Seat, chosen: boolean) => string;
}

interface Limits {
  atMin: boolean;
  atMax: boolean;
}
interface ZoomActions {
  zoomBy: (factor: number) => void;
  fit: () => void;
}

interface ChoiceSettings {
  value: readonly string[];
  isLocked: boolean;
  readOnly: boolean;
  toggle: (id: string, event: Event) => void;
  notice: Notice | null;
  lonely: string;
  sum: string | null;
  field: FormValueField;
  naming: Pick<HTMLAttributes<Element>, "aria-label" | "aria-labelledby" | "aria-describedby">;
  zoom: { current: ZoomActions | null };
  limits: Limits;
  setLimits: (next: Limits) => void;
}

interface Notice {
  text: string;
  isWarning: boolean;
}

const PlanContext = createContext<PlanSettings | null>(null);
const ChoiceContext = createContext<ChoiceSettings | null>(null);

function usePlan(part: string): PlanSettings {
  const plan = useContext(PlanContext);
  if (!plan) throw new Error(`Glowyx UI: ${part} has to stand in a SeatPicker.`);
  return plan;
}
const useChoice = () => useContext(ChoiceContext) as ChoiceSettings;

export interface SeatPickerOwnProps extends Pick<MoneySettings, "currency" | "locale"> {
  /**
   * The seats, each with its place in seat widths. `seatBlock` makes those of a simple hall. Hand on a new
   * list when one of them changes, and give those that your server holds for this visitor as `"free"`.
   */
  seats: readonly Seat[];
  /** The parts of the hall, with their names and prices. */
  zones?: readonly SeatPickerZone[] | undefined;
  /** The ids of the chosen seats, when you control them. */
  value?: readonly string[] | undefined;
  /** Those at the start, and after a form's reset. */
  defaultValue?: readonly string[] | undefined;
  /**
   * Runs with every change, also when a chosen seat isn't free any more in new `seats`: it is let go then,
   * with a message that names it.
   */
  onValueChange?: ((value: string[], details: SeatPickerChange) => void) | undefined;
  /** How many can be chosen. With 1 a press on another seat moves the choice there. */
  max?: number | undefined;
  /** Runs on a press when `max` are chosen. The plan explains it by itself. */
  onLimit?: ((max: number) => void) | undefined;
  /** Warns when a single free seat would be left alone. It forbids nothing. Default `false`. */
  noGaps?: boolean | undefined;
  /** Has `best`, for a button of yours that chooses for people. */
  actionsRef?: Ref<SeatPickerActions> | undefined;
  /** Default `"round"`. */
  seatShape?: SeatShape | undefined;
  /** How far seats are apart when there is room for all: 24 or 32px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The name in the form's data. Each seat's id is one entry. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** At least one seat has to be chosen. Default `false`. */
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  /** Shows the choice of a finished booking, also when its seats are taken by now. */
  readOnly?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<SeatPickerLabels> | undefined;
  /** The parts in an order of yours. Default: the legend, the plan, and the list beside or below it. */
  children?: ReactNode | undefined;
}

export type SeatPickerProps = SeatPickerOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof SeatPickerOwnProps>;

const NO_ZONES: readonly SeatPickerZone[] = [];
const NONE: readonly string[] = [];

/**
 * Chooses seats on the plan of a hall, a bus or a plane. It holds the choice; its parts draw it.
 * `className`, `ref` and the rest of the props go to the element around them, `aria-label`,
 * `aria-labelledby` and `aria-describedby` to the plan.
 */
export const SeatPicker = forwardRef<HTMLDivElement, SeatPickerProps>(function SeatPicker(
  {
    seats,
    zones = NO_ZONES,
    value: valueProp,
    defaultValue = NONE,
    onValueChange,
    max,
    onLimit,
    noGaps = false,
    actionsRef,
    seatShape = "round",
    size = "md",
    currency: ownCurrency,
    locale: ownLocale,
    name,
    form,
    required,
    disabled,
    readOnly = false,
    labels,
    children,
    className,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    ...props
  },
  forwardedRef,
) {
  const { key: resets, ref } = useFormReset(forwardedRef as ForwardedRef<HTMLDivElement>);
  const [value, setValue] = useResetValue(resets, valueProp, defaultValue);
  const [notice, setNotice] = useResetValue<Notice | null>(resets, undefined, null);
  const [limits, setLimits] = useState<Limits>({ atMin: true, atMax: false });
  const layout = useRef<HTMLDivElement>(null);
  // What takes the focus when the form refuses the choice, or its label is pressed: the seat Tab goes to.
  const [focusRef] = useState<RefObject<HTMLElement | null>>(() => ({
    get current() {
      return layout.current?.querySelector<HTMLElement>("[data-seat][tabindex='0']") ?? null;
    },
  }));
  const zoom = useRef<ZoomActions | null>(null);
  const { announce, region } = useAnnounce();
  const { currency, format } = useMoney({ currency: ownCurrency, locale: ownLocale }, "SeatPicker");
  const words = useMemo(() => ({ ...defaultLabels, ...labels }), [labels]);
  const plan = useMemo(() => planOf(seats, zones), [seats, zones]);

  const settings = useMemo<PlanSettings>(() => {
    const placeOf = (id: string) => {
      const seat = plan.byId.get(id);
      return seat ? words.place({ row: seat.row, numbers: [seat.number] }) : id;
    };
    const priceOf = (seat: Seat) => seat.price ?? plan.zones.get(seat.zone)?.price;
    return {
      plan,
      words,
      shape: seatShape,
      size,
      max,
      placeOf,
      placesOf(ids) {
        const chosen = new Set(ids);
        const known = plan.rows.flatMap(({ name, seats }) => {
          const numbers = seats.filter(({ id }) => chosen.has(id)).map(({ number }) => number);
          return numbers.length > 0 ? words.place({ row: name, numbers }) : [];
        });
        return [...known, ...ids.filter((id) => !plan.byId.has(id))];
      },
      priceOf,
      write: format,
      nameOf(seat, chosen) {
        const price = priceOf(seat);
        return words.seat({
          place: placeOf(seat.id),
          zone: plan.zones.get(seat.zone)?.label,
          price: price === undefined ? undefined : format(price),
          status: words.status(chosen ? "chosen" : seat.status),
          note: seat.note && words.note(seat.note),
        });
      },
    };
  }, [plan, words, seatShape, size, max, format]);
  const { placeOf, placesOf, priceOf } = settings;

  const say = (text: string, isWarning = true) => {
    setNotice({ text, isWarning });
    announce(text);
  };
  const change = (
    next: string[],
    reason: SeatPickerChange["reason"],
    ids: readonly string[],
    event?: Event,
  ) => {
    setValue(next);
    setNotice(null);
    onValueChange?.(next, { reason, ids, event });
  };

  const toggle = useStableCallback((id: string, event: Event) => {
    const seat = plan.byId.get(id);
    if (readOnly || !seat) return;
    if (value.includes(id)) {
      const rest = value.filter((each) => each !== id);
      change(rest, "remove", [id], event);
    } else if (seat.status !== "free") {
      say(words.refused({ place: placeOf(id), status: seat.status }));
    } else if (max === 1) {
      change([id], "choose", [id], event);
    } else if (max !== undefined && value.length >= max) {
      say(words.limit(max));
      onLimit?.(max);
    } else {
      change([...value, id], "choose", [id], event);
    }
  });

  const best = useStableCallback<Parameters<SeatPickerActions["best"]>, string[] | null>(
    (count, options) => {
      const wanted = Math.min(count, max ?? count);
      const beside = bestSeats(seats, wanted, options);
      const found = beside ?? bestSeats(seats, wanted, { ...options, together: false });
      if (!found) {
        say(words.bestNone(wanted));
        return null;
      }
      change(found, "best", found);
      if (found.length === 0) return found;
      say(
        words.best({ places: placesOf(found), count: wanted, together: beside !== null }),
        beside === null,
      );
      return found;
    },
  );
  useImperativeHandle(actionsRef, () => ({ best }), [best]);

  // Somebody else may take a seat while it is chosen here. An empty list is one that isn't there yet.
  const lost =
    readOnly || seats.length === 0
      ? ""
      : JSON.stringify(value.filter((id) => plan.byId.get(id)?.status !== "free"));
  const letGo = useStableCallback((ids: string[]) => {
    const rest = value.filter((id) => !ids.includes(id));
    change(rest, "taken", ids);
    say(words.lost(placesOf(ids), rest.length));
  });
  // An owner may keep the seat all the same, and is told once for each list. A reset may bring it back.
  const told = useRef<{ seats: readonly Seat[]; lost: string } | null>(null);
  useEffect(() => {
    if (!lost || lost === "[]") {
      told.current = null;
      return;
    }
    if (told.current?.seats === seats && told.current.lost === lost) return;
    told.current = { seats, lost };
    letGo(JSON.parse(lost) as string[]);
  }, [seats, lost, letGo]);

  const alone = noGaps && !readOnly ? lonelySeats(seats, value) : [];
  const lonely = alone.length > 0 ? words.lonely(placesOf(alone)) : "";
  const warned = useRef(lonely);
  useEffect(() => {
    if (warned.current === lonely) return;
    warned.current = lonely;
    if (lonely) announce(lonely);
  }, [lonely, announce]);

  const prices = value.flatMap((id) => {
    const seat = plan.byId.get(id);
    return seat ? [priceOf(seat)] : [];
  });
  const sum =
    currency && prices.length > 0 && prices.every((price) => price !== undefined)
      ? format(sumMoney(prices as MoneyAmount[], currency))
      : null;

  return (
    <div
      ref={ref}
      data-slot="seat-picker"
      data-size={size}
      data-readonly={readOnly ? "" : undefined}
      className={cn(
        "@container/seat-picker relative w-full min-w-0 text-foreground text-sm",
        className,
      )}
      {...props}
    >
      <PlanContext.Provider value={settings}>
        <FormValue
          value={value}
          name={name}
          form={form}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          focusRef={focusRef}
        >
          {(field) => (
            <ChoiceContext.Provider
              value={{
                value,
                isLocked: readOnly || field.disabled,
                readOnly,
                toggle,
                notice,
                lonely,
                sum,
                field,
                naming: {
                  "aria-label":
                    ariaLabel ??
                    (ariaLabelledBy || field["aria-labelledby"] ? undefined : words.name),
                  "aria-labelledby":
                    ariaLabelledBy ?? (ariaLabel ? undefined : field["aria-labelledby"]),
                  "aria-describedby":
                    [ariaDescribedBy, field["aria-describedby"]].filter(Boolean).join(" ") ||
                    undefined,
                },
                zoom,
                limits,
                setLimits,
              }}
            >
              {/* biome-ignore lint/a11y/noStaticElementInteractions: it only hears whether the focus is in it */}
              <div
                ref={layout}
                data-slot="seat-picker-layout"
                data-disabled={field.disabled ? "" : undefined}
                onFocus={field.onFocus}
                onBlur={field.onBlur}
                className="flex min-w-0 flex-col gap-4 data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50 forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100"
              >
                {children ?? (
                  <>
                    <SeatPickerLegend />
                    <div
                      data-slot="seat-picker-columns"
                      className="flex min-w-0 flex-col gap-4 @2xl/seat-picker:flex-row"
                    >
                      <SeatPickerMap className="@2xl/seat-picker:flex-1" />
                      <SeatPickerList className="@2xl/seat-picker:w-64 @2xl/seat-picker:shrink-0" />
                    </div>
                  </>
                )}
              </div>
            </ChoiceContext.Provider>
          )}
        </FormValue>
      </PlanContext.Provider>
      {region}
    </div>
  );
});

/** So many units of the drawing are one seat width. */
const UNIT = 20;
/** Rounded, since the last digits of a sine differ between a server and a browser. */
const units = (seatWidths: number) => Math.round(seatWidths * UNIT * 100) / 100;

/**
 * The looks of all seats, once on the drawing: a hall has thousands, and the classes on each would be more
 * than all the rest of the page. Free ones are tinted with their zone, taken ones small and hollow, held
 * ones hatched, chosen ones filled and ticked: no two of them differ by colour alone.
 */
const seatClasses = [
  "[&_[data-seat]>:first-child]:fill-[color-mix(in_oklab,var(--glowyx-seat-picker-zone)_16%,var(--card))] [&_[data-seat]>:first-child]:stroke-(--glowyx-seat-picker-zone) [&_[data-seat]>:first-child]:stroke-[1.5]",
  "[&_[data-seat]>:first-child]:transition-[fill] [&_[data-seat]>:first-child]:duration-150 motion-reduce:[&_[data-seat]>:first-child]:transition-none",
  "[&_[data-status]>:first-child]:fill-transparent [&_[data-status]>:first-child]:stroke-muted-foreground/60 [&_[data-status]>:first-child]:stroke-1 [&_[data-status=blocked]>:first-child]:[stroke-dasharray:1.5_2]",
  "[&_[data-hatch]]:stroke-1 [&_[data-hatch]]:stroke-muted-foreground",
  "[&_[data-selected]>:first-child]:fill-(--glowyx-seat-picker-fill,--theme(--color-primary)) [&_[data-selected]>:first-child]:stroke-(color:--glowyx-seat-picker-fill,--theme(--color-primary)) [&_[data-selected]>:first-child]:[stroke-dasharray:none] [&_[data-selected]>:first-child]:[filter:drop-shadow(0_0_2.5px_color-mix(in_oklab,var(--glowyx-seat-picker-fill,var(--primary))_calc(35%_+_35%_*_var(--glow-dark,0)),transparent))]",
  "[&_[data-seat]_svg]:text-foreground [&_[data-selected]_svg]:text-primary-foreground [&_[data-seat]_text]:fill-foreground [&_[data-seat]_text]:font-medium [&_[data-seat]_text]:text-[8px] [&_[data-dot]]:fill-foreground [&_[data-dot]]:stroke-[1.5] [&_[data-dot]]:stroke-card",
  "[print-color-adjust:exact] forced-colors:[&_[data-seat]>:first-child]:fill-[Canvas] forced-colors:[&_[data-seat]>:first-child]:stroke-[CanvasText] forced-colors:[&_[data-status]>:first-child]:stroke-[GrayText] forced-colors:[&_[data-hatch]]:stroke-[GrayText]",
  "forced-colors:[&_[data-selected]>:first-child]:fill-[Highlight] forced-colors:[&_[data-selected]>:first-child]:stroke-[Highlight] forced-colors:[&_[data-selected]_svg]:text-[HighlightText]",
].join(" ");

interface DrawnSeat {
  status: SeatStatus;
  selected: boolean;
  note: string | undefined;
  shape: SeatShape;
  /** In place of the number or the sign. */
  children?: ReactNode | undefined;
}

/** The shape, and what stands in it. */
function drawSeat({ status, selected, note, shape, children }: DrawnSeat): ReactElement {
  const isOpen = selected || status === "free";
  const reach = isOpen ? 8.25 : 5.5;
  return (
    <>
      {shape === "round" ? (
        <circle r={reach} />
      ) : (
        <rect x={-reach} y={-reach} width={2 * reach} height={2 * reach} rx={isOpen ? 4 : 2.5} />
      )}
      {status === "held" && !selected && <path data-hatch="" d="M-4 1L1 -4M-3 3L3 -3M-1 4L4 -1" />}
      {selected ? (
        <CheckIcon x={-5.5} y={-5.5} width={11} height={11} strokeWidth={3} aria-hidden="true" />
      ) : (
        isOpen &&
        (children ??
          (note === "wheelchair" && (
            <AccessibilityIcon x={-5.5} y={-5.5} width={11} height={11} aria-hidden="true" />
          )))
      )}
      {isOpen && note && note !== "wheelchair" && <circle data-dot="" cx={6} cy={-6} r={3} />}
    </>
  );
}

export interface SeatPickerSeatOwnProps {
  seat: Seat;
  /** Whether it is chosen. Default `false`. */
  selected?: boolean | undefined;
  /** Whether Tab goes to it. One seat of the plan has it. Default `false`. */
  active?: boolean | undefined;
  /** SVG in place of its number, drawn round 0, 0: a seat is about 16 units wide. */
  children?: ReactNode | undefined;
}
export type SeatPickerSeatProps = SeatPickerSeatOwnProps &
  Omit<SVGAttributes<SVGGElement>, keyof SeatPickerSeatOwnProps>;

/** One seat of the plan. SeatPickerMap draws them; take it in `renderSeat` to put something else in it. */
export const SeatPickerSeat = forwardRef<SVGGElement, SeatPickerSeatProps>(function SeatPickerSeat(
  { seat, selected = false, active = false, children, ...props },
  ref,
) {
  const { shape, nameOf } = usePlan("SeatPickerSeat");
  const { status, note, number } = seat;
  return (
    // biome-ignore lint/a11y/useSemanticElements: a table cell can't stand in a drawing
    <g
      ref={ref}
      role="gridcell"
      tabIndex={active ? 0 : -1}
      aria-label={nameOf(seat, selected)}
      aria-selected={selected}
      aria-disabled={(status !== "free" && !selected) || undefined}
      transform={`translate(${units(seat.x)} ${units(seat.y)})`}
      data-slot="seat-picker-seat"
      data-seat={seat.id}
      data-status={status === "free" ? undefined : status}
      data-selected={selected ? "" : undefined}
      suppressHydrationWarning
      {...props}
    >
      {drawSeat({
        status,
        selected,
        note,
        shape,
        children:
          children ??
          (note === "wheelchair" ? undefined : (
            <text textAnchor="middle" dy="0.35em">
              {number}
            </text>
          )),
      })}
      {active &&
        (shape === "round" ? (
          <circle data-ring="" r={11} />
        ) : (
          <rect data-ring="" x={-11} y={-11} width={22} height={22} rx={6.5} />
        ))}
    </g>
  );
});

/** What `renderSeat` hands on to SeatPickerSeat. */
export interface SeatPickerSeatState {
  selected: boolean;
  active: boolean;
}
type RenderSeat = (seat: Seat, state: SeatPickerSeatState) => ReactElement;

const drawnByUs: RenderSeat = (seat, state) => <SeatPickerSeat seat={seat} {...state} />;

const Place = memo(function Place({
  seat,
  render,
  selected,
  active,
}: SeatPickerSeatState & { seat: Seat; render: RenderSeat }) {
  return render(seat, { selected, active });
});

interface RowsProps {
  rows: readonly PlanRow[];
  chosen: ReadonlySet<string>;
  active: string | undefined;
  showRows: boolean;
  render: RenderSeat;
}

/** Apart from the frame, which draws again on every step of a zoom. */
const Rows = memo(function Rows({ rows, chosen, active, showRows, render }: RowsProps) {
  return rows.map(({ key, name, color, seats, names }) => (
    <Fragment key={key}>
      {/* biome-ignore lint/a11y/useSemanticElements: a table row can't stand in a drawing */}
      <g role="row" style={{ "--glowyx-seat-picker-zone": color } as CSSProperties}>
        {seats.map((seat) => (
          <Place
            key={seat.id}
            seat={seat}
            render={render}
            selected={chosen.has(seat.id)}
            active={active === seat.id}
          />
        ))}
      </g>
      {showRows &&
        names.map(({ x, y }) => (
          // biome-ignore lint/a11y/noAriaHiddenOnFocusable: nothing in a drawing takes the focus by itself
          <text
            key={x}
            aria-hidden="true"
            data-slot="seat-picker-row-name"
            x={units(x)}
            y={units(y)}
            dy="0.35em"
            textAnchor="middle"
            className="fill-muted-foreground font-medium text-[8px]"
          >
            {name}
          </text>
        ))}
    </Fragment>
  ));
});

/** How far apart seats have to be on the screen, in px, for a finger to press the right one. */
const PRESSABLE = 23;
/** How far apart they are after a press on a smaller plan, and when the zoom ends. */
const CLOSE = 36;
const CLOSEST = 48;
/** From here on their numbers can be read. */
const READABLE = 20;
/** Two quick presses on a seat choose it and let it go. For the frame they would be a zoom. */
const QUICK = 400;

const PITCH = { sm: 1.5, md: 2 };

export interface SeatPickerMapOwnProps {
  /** What everybody looks at, in a word: an arc of light with it stands before the first row. */
  stage?: string | undefined;
  /** Doors, stairs and the like. */
  decor?: readonly SeatPickerDecor[] | undefined;
  /** Draws a seat: hand both on to a SeatPickerSeat. Make it outside the component, or every press draws all. */
  renderSeat?: RenderSeat | undefined;
  /** Writes the names of the rows beside them. Default `true`. */
  showRows?: boolean | undefined;
  /** Puts a SeatPickerZoom below the plan. Default `true`. */
  showZoom?: boolean | undefined;
}
export type SeatPickerMapProps = SeatPickerMapOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof SeatPickerMapOwnProps | "children">;

const NO_DECOR: readonly SeatPickerDecor[] = [];

/** The plan, which can be moved and enlarged, and a line below it that tells about the seat one is at. */
export const SeatPickerMap = forwardRef<HTMLDivElement, SeatPickerMapProps>(function SeatPickerMap(
  {
    stage,
    decor = NO_DECOR,
    renderSeat = drawnByUs,
    showRows = true,
    showZoom = true,
    className,
    ...props
  },
  ref,
) {
  const { plan, words, size, max, nameOf } = usePlan("SeatPickerMap");
  const choice = useChoice();
  const { value, field, naming, isLocked, readOnly, toggle, zoom, setLimits } = choice;
  const id = useId();
  const frame = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  /** How far apart seats are when all of them are seen, in px. Until it is measured, as far as they can be. */
  const [room, setRoom] = useState<number | null>(null);
  const lastPress = useRef({ time: -QUICK, x: 0, y: 0 });

  const chosen = useMemo(() => new Set(value), [value]);
  const active = useMemo(() => {
    if (at !== null && plan.byId.has(at)) return at;
    const isFree = ({ status }: Seat) => status === "free";
    const first = value.find((id) => plan.byId.has(id));
    return first ?? (plan.seats.find(isFree) ?? plan.seats[0])?.id;
  }, [plan, at, value]);

  const box = useMemo(() => {
    let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
    const hold = (x: number, y: number, halfWidth: number, halfHeight: number) => {
      left = Math.min(left, x - halfWidth);
      right = Math.max(right, x + halfWidth);
      top = Math.min(top, y - halfHeight);
      bottom = Math.max(bottom, y + halfHeight);
    };
    for (const { x, y } of plan.seats) hold(x, y, 0.5, 0.5);
    for (const { x, y, width, height } of decor) hold(x, y, width / 2, height / 2);
    if (showRows) {
      for (const { names } of plan.rows) for (const { x, y } of names) hold(x, y, 0.3, 0.3);
    }
    if (left > right) [left, right, top, bottom] = [0, 8, 0, 4];
    const pad = 0.6;
    const front = stage ? 2.2 : 0;
    return {
      x: left - pad,
      y: top - pad - front,
      width: right - left + 2 * pad,
      height: bottom - top + 2 * pad + front,
    };
  }, [plan, decor, showRows, stage]);

  const pitch = PITCH[size];
  const near = room ?? pitch * 16;
  const { view, zoomTo, zoomBy, fit, frameRef, frameProps, contentRef, contentProps } = usePanZoom({
    content: box,
    maxZoom: Math.max(2, CLOSEST / near),
  });
  const takeFrame = useMergedRefs(frame, frameRef);
  const apart = near * view.zoom;
  const isSmall = apart < PRESSABLE;

  useIsomorphicLayoutEffect(() => {
    const element = frame.current;
    if (!element) return;
    const measure = () => {
      const [width, height] = [element.clientWidth, element.clientHeight];
      if (width > 0 && height > 0) setRoom(Math.min(width / box.width, height / box.height));
    };
    measure();
    return observeSize(element, measure);
  }, [box]);

  useEffect(() => {
    // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
    zoom.current = { zoomBy, fit };
    return () => {
      zoom.current = null;
    };
  });
  const atMin = view.zoom <= 1.001;
  const atMax = view.zoom >= Math.max(2, CLOSEST / near) - 0.001;
  useEffect(() => setLimits({ atMin, atMax }), [atMin, atMax, setLimits]);

  /** The place in the plan under the pointer: as parts of it, and the seat there, or the one beside it. */
  const under = (event: MouseEvent<Element>) => {
    const drawing = event.currentTarget.querySelector("svg") ?? event.currentTarget;
    const { left, top, width, height } = drawing.getBoundingClientRect();
    const part = {
      x: width > 0 ? (event.clientX - left) / width : 0.5,
      y: height > 0 ? (event.clientY - top) / height : 0.5,
    };
    const hit = (event.target as Element).closest<SVGElement>("[data-seat]")?.dataset.seat;
    if (hit !== undefined) return { part, seat: hit };
    const [x, y] = [box.x + part.x * box.width, box.y + part.y * box.height];
    const beside = plan.seats.find(
      (seat) => Math.abs(seat.x - x) < 0.5 && Math.abs(seat.y - y) < 0.5,
    );
    return { part, seat: beside?.id ?? null };
  };

  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    if (field.disabled) return;
    const { part, seat } = under(event);
    // A screen reader presses without a place, and has read which seat it is.
    if (isSmall && event.detail !== 0) {
      zoomTo((view.zoom * CLOSE) / apart, part);
      return;
    }
    if (seat === null) return;
    setAt(seat);
    if (!isLocked) toggle(seat, event.nativeEvent);
  };

  const goTo = (id: string) => {
    setAt(id);
    const seats = frame.current?.querySelectorAll<SVGElement>("[data-seat]") ?? [];
    [...seats].find((each) => each.dataset.seat === id)?.focus();
  };
  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    const from = (event.target as Element).closest<SVGElement>("[data-seat]")?.dataset.seat;
    if (from === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    const { key } = event;
    if (/^Arrow/.test(key)) {
      goTo(nextSeat(plan.seats, from, key.slice(5).toLowerCase() as SeatDirection));
    } else if (key === "Home" || key === "End") {
      const row = plan.rows.find(({ seats }) => seats.some((seat) => seat.id === from));
      goTo((key === "Home" ? row?.seats[0] : row?.seats.at(-1))?.id ?? from);
    } else if (key === "Enter" || key === " ") {
      if (!event.repeat && !isLocked) toggle(from, event.nativeEvent);
    } else if (key === "+" || key === "=") zoomBy(1.5);
    else if (key === "-") zoomBy(1 / 1.5);
    else if (key === "0") fit();
    else return;
    event.preventDefault();
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const last = lastPress.current;
    lastPress.current = { time: event.timeStamp, x: event.clientX, y: event.clientY };
    const isSecond =
      event.isPrimary &&
      event.timeStamp - last.time < QUICK &&
      Math.hypot(event.clientX - last.x, event.clientY - last.y) < 24;
    if (!isSecond) frameProps.onPointerDown(event);
  };

  const told = plan.byId.get(hovered ?? focused ?? "");
  const details = told
    ? nameOf(told, chosen.has(told.id))
    : isSmall && !field.disabled
      ? words.closer
      : "";
  const high = (rem: number) => `min(${box.height * pitch}rem, ${rem}rem)`;
  const [middle, front] = [units(box.x + box.width / 2), units(box.y)];
  const reach = units(Math.min(box.width * 0.42, 12));
  const arc = `M${middle - reach} ${front + 22}Q${middle} ${front + 2} ${middle + reach} ${front + 22}`;

  return (
    <div
      ref={ref}
      data-slot="seat-picker-map"
      className={cn("@container/seat-picker-map flex min-w-0 flex-col gap-2", className)}
      {...props}
    >
      {/* The seats inside it have the keys, and a screen reader's press comes to them. */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: see above */}
      <div
        ref={takeFrame}
        {...frameProps}
        tabIndex={undefined}
        onPointerDown={onPointerDown}
        onClick={onClick}
        data-slot="seat-picker-frame"
        className="w-full rounded-(--glowyx-seat-picker-radius,--theme(--radius-lg)) border border-border bg-card has-[[data-seat]:focus-visible]:border-ring forced-colors:has-[[data-seat]:focus-visible]:border-[Highlight]"
        style={{
          ...frameProps.style,
          height: `max(${high(15)}, min(${high(32)}, ${(100 * box.height) / box.width}cqw))`,
        }}
      >
        {/* biome-ignore lint/a11y/useSemanticElements: a table can't be drawn like this */}
        <svg
          ref={contentRef}
          {...contentProps}
          // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: its cells take the focus and the keys
          role="grid"
          {...naming}
          id={field.id}
          // One seat of the plan is always in the Tab order.
          tabIndex={-1}
          aria-multiselectable={max === 1 ? undefined : true}
          aria-readonly={readOnly || undefined}
          aria-disabled={field.disabled || undefined}
          viewBox={[box.x, box.y, box.width, box.height].map(units).join(" ")}
          data-slot="seat-picker-plan"
          data-numbers={apart >= READABLE ? "" : undefined}
          className={cn(
            "select-none focus-visible:outline-hidden",
            seatClasses,
            // Numbers and signs only from where they can be read.
            "[&:not([data-numbers])_[data-seat]_text]:hidden",
            "[&_[data-ring]]:hidden [&_[data-ring]]:fill-none [&_[data-ring]]:stroke-[2.5] [&_[data-ring]]:stroke-ring forced-colors:[&_[data-ring]]:stroke-[Highlight]",
            "[&_[data-seat]:focus-visible]:outline-hidden [&_[data-seat]:focus-visible>[data-ring]]:block",
            !isLocked &&
              "[&_[data-seat]:not([data-status])]:cursor-(--glowyx-cursor-action,pointer) [@media(hover:hover)]:[&_[data-seat]:not([data-status],[data-selected]):hover>:first-child]:fill-[color-mix(in_oklab,var(--glowyx-seat-picker-zone)_40%,var(--card))]",
          )}
          onKeyDown={onKeyDown}
          onFocus={({ target }) => {
            const { seat } = (target as unknown as SVGElement).dataset;
            if (seat === undefined) return;
            setAt(seat);
            setFocused(seat);
          }}
          onBlur={() => setFocused(null)}
          onPointerMove={(event) => {
            if (event.pointerType !== "mouse") return;
            const seat = (event.target as Element).closest<SVGElement>("[data-seat]");
            setHovered(seat?.dataset.seat ?? null);
          }}
          onPointerLeave={() => setHovered(null)}
        >
          {stage && (
            // biome-ignore lint/a11y/noAriaHiddenOnFocusable: nothing in a drawing takes the focus by itself
            <g aria-hidden="true">
              <defs>
                <linearGradient id={`${id}-light`} x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="var(--glow-1)" stopOpacity="0.32" />
                  <stop offset="1" stopColor="var(--glow-1)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d={`${arc}L${middle + reach * 0.88} ${front + 50}Q${middle} ${front + 32} ${middle - reach * 0.88} ${front + 50}Z`}
                fill={`url(#${id}-light)`}
              />
              <path
                d={arc}
                data-slot="seat-picker-stage"
                className="fill-none stroke-2 stroke-primary [stroke-linecap:round]"
              />
              <text
                x={middle}
                y={front + 27}
                textAnchor="middle"
                data-slot="seat-picker-stage-name"
                className="fill-foreground font-medium text-[9px]"
              >
                {stage}
              </text>
            </g>
          )}
          {decor.map(({ x, y, width, height, label, round }) => (
            // biome-ignore lint/a11y/noAriaHiddenOnFocusable: nothing in a drawing takes the focus by itself
            <g key={`${x} ${y}`} aria-hidden="true">
              <rect
                x={units(x - width / 2)}
                y={units(y - height / 2)}
                width={units(width)}
                height={units(height)}
                rx={round ? units(width / 2) : 4}
                ry={round ? units(height / 2) : 4}
                data-slot="seat-picker-decor"
                className="fill-muted stroke-border"
              />
              {label && (
                <text
                  x={units(x)}
                  y={units(y)}
                  dy="0.35em"
                  textAnchor="middle"
                  data-slot="seat-picker-decor-name"
                  className="fill-muted-foreground text-[8px]"
                >
                  {label}
                </text>
              )}
            </g>
          ))}
          <Rows
            rows={plan.rows}
            chosen={chosen}
            active={active}
            showRows={showRows}
            render={renderSeat}
          />
        </svg>
      </div>
      <div
        data-slot="seat-picker-bar"
        className="flex min-h-8 min-w-0 items-start justify-between gap-3"
      >
        {/* The seat itself says the same to a screen reader. */}
        <p
          aria-hidden={told ? "true" : undefined}
          data-slot="seat-picker-details"
          className="wrap-anywhere m-0 min-w-0 py-1.5 text-muted-foreground"
        >
          <span dir="auto" data-slot="seat-picker-details-text">
            {details}
          </span>
        </p>
        {showZoom && <SeatPickerZoom className="shrink-0" />}
      </div>
      <Notes notice={choice.notice} lonely={choice.lonely} />
    </div>
  );
});

/** What went wrong or was done, under the plan. The same is said aloud. */
function Notes({ notice, lonely }: Pick<ChoiceSettings, "notice" | "lonely">) {
  const lines = [
    ...(notice ? [{ slot: "seat-picker-notice", ...notice }] : []),
    ...(lonely ? [{ slot: "seat-picker-lonely", text: lonely, isWarning: true }] : []),
  ];
  return lines.map(({ slot, text, isWarning }) => (
    <p
      key={slot}
      data-slot={slot}
      className="wrap-anywhere m-0 flex min-w-0 items-start gap-2 rounded-md bg-muted px-3 py-2"
    >
      {isWarning && (
        <TriangleAlertIcon
          aria-hidden="true"
          data-slot="seat-picker-note-icon"
          className={cn(
            "mt-[calc((1lh-1rem)/2)] size-4 shrink-0 text-(--glowyx-tone)",
            toneRing.warning,
          )}
        />
      )}
      <span data-slot="seat-picker-note-text" dir="auto" className="min-w-0">
        {text}
      </span>
    </p>
  ));
}

export type SeatPickerZoomProps = Omit<HTMLAttributes<HTMLDivElement>, "children">;

/** The buttons for the zoom. They belong below the plan, where they cover no seat. */
export const SeatPickerZoom = forwardRef<HTMLDivElement, SeatPickerZoomProps>(
  function SeatPickerZoom({ className, ...props }, ref) {
    const { words } = usePlan("SeatPickerZoom");
    const { zoom, limits } = useChoice();
    const buttons = [
      {
        label: words.zoomOut,
        Icon: MinusIcon,
        isOff: limits.atMin,
        act: () => zoom.current?.zoomBy(1 / 1.6),
      },
      {
        label: words.zoomIn,
        Icon: PlusIcon,
        isOff: limits.atMax,
        act: () => zoom.current?.zoomBy(1.6),
      },
      {
        label: words.zoomFit,
        Icon: MaximizeIcon,
        isOff: limits.atMin,
        act: () => zoom.current?.fit(),
      },
    ];
    return (
      <div
        ref={ref}
        data-slot="seat-picker-zoom"
        className={cn("flex items-center gap-1", className)}
        {...props}
      >
        {buttons.map(({ label, Icon, isOff, act }) => (
          <IconButton
            key={label}
            label={label}
            size="sm"
            variant="outline"
            disabled={isOff}
            // The one that is pressed goes out of use at the end, and keeps the focus.
            focusableWhenDisabled
            onClick={act}
          >
            <Icon />
          </IconButton>
        ))}
      </div>
    );
  },
);

export type SeatPickerLegendProps = Omit<HTMLAttributes<HTMLUListElement>, "children">;

/** The zones with their prices, and the signs that occur on this plan. */
export const SeatPickerLegend = forwardRef<HTMLUListElement, SeatPickerLegendProps>(
  function SeatPickerLegend({ className, ...props }, ref) {
    const { plan, words, shape, write } = usePlan("SeatPickerLegend");
    const has = (status: SeatStatus) => plan.seats.some((seat) => seat.status === status);
    const notes = [...new Set(plan.seats.flatMap(({ note }) => note || []))];
    const sign = { status: "free" as SeatStatus, selected: false, note: undefined };
    const entries = [
      ...[...plan.zones.values()].map(({ id, label, price, color }) => ({
        ...sign,
        key: `zone ${id}`,
        label,
        color,
        price: price === undefined ? null : write(price),
      })),
      { ...sign, key: "chosen", label: words.legendChosen, selected: true },
      ...(has("taken")
        ? [{ ...sign, key: "taken", label: words.legendTaken, status: "taken" as const }]
        : []),
      ...(has("held")
        ? [{ ...sign, key: "held", label: words.legendHeld, status: "held" as const }]
        : []),
      ...notes.map((note) => ({ ...sign, key: `note ${note}`, label: words.note(note), note })),
    ].map((entry) => ({ color: "var(--muted-foreground)", price: null, ...entry }));
    return (
      <ul
        ref={ref}
        aria-label={words.legend}
        data-slot="seat-picker-legend"
        className={cn("m-0 flex min-w-0 list-none flex-wrap gap-x-5 gap-y-2 p-0", className)}
        {...props}
      >
        {entries.map(({ key, label, price, color, ...seat }) => (
          <li
            key={key}
            data-slot="seat-picker-legend-item"
            className="wrap-anywhere flex min-w-0 items-center gap-2"
          >
            <svg
              aria-hidden="true"
              viewBox="-11 -11 22 22"
              data-slot="seat-picker-sign"
              className={cn("size-5 shrink-0 overflow-visible", seatClasses)}
              style={{ "--glowyx-seat-picker-zone": color } as CSSProperties}
            >
              <g
                data-seat=""
                data-status={seat.status === "free" ? undefined : seat.status}
                data-selected={seat.selected ? "" : undefined}
              >
                {drawSeat({ ...seat, shape })}
              </g>
            </svg>
            <span data-slot="seat-picker-legend-label" className="min-w-0 first-letter:uppercase">
              {label}
            </span>
            {price !== null && (
              <span
                data-slot="seat-picker-legend-price"
                className="text-muted-foreground tabular-nums"
                suppressHydrationWarning
              >
                {price}
              </span>
            )}
          </li>
        ))}
      </ul>
    );
  },
);

export type SeatPickerListProps = Omit<HTMLAttributes<HTMLDivElement>, "children">;

/** The choice in words: each seat with its price and a cross, and the sum. */
export const SeatPickerList = forwardRef<HTMLDivElement, SeatPickerListProps>(
  function SeatPickerList({ className, ...props }, forwardedRef) {
    const { plan, words, max, placeOf, priceOf, write } = usePlan("SeatPickerList");
    const { value, isLocked, toggle, sum } = useChoice();
    const id = useId();
    const root = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(root, forwardedRef);
    // The cross that was pressed goes. The next one takes the focus, or the one before, or the list.
    const removed = useRef<{ id: string; at: number } | null>(null);
    useEffect(() => {
      // An owner that asks a server first lets it go later, or never.
      if (removed.current === null || value.includes(removed.current.id)) return;
      const { at } = removed.current;
      removed.current = null;
      const { activeElement, body } = document;
      if (activeElement && activeElement !== body) return;
      const crosses = root.current?.querySelectorAll<HTMLElement>("li button") ?? [];
      (crosses[at] ?? crosses[at - 1] ?? root.current)?.focus();
    });
    return (
      // biome-ignore lint/a11y/useSemanticElements: it holds a list and a sum, not the fields of a form
      <div
        ref={ref}
        role="group"
        aria-labelledby={`${id}-title`}
        tabIndex={-1}
        data-slot="seat-picker-list"
        className={cn(
          "flex min-w-0 flex-col gap-2 rounded-lg focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
          className,
        )}
        {...props}
      >
        <p
          data-slot="seat-picker-list-head"
          className="m-0 flex min-w-0 items-baseline justify-between gap-3"
        >
          <span id={`${id}-title`} data-slot="seat-picker-list-title" className="font-semibold">
            {words.list}
          </span>
          {(value.length > 0 || max !== undefined) && (
            <span
              dir="auto"
              data-slot="seat-picker-count"
              className="shrink-0 text-muted-foreground tabular-nums"
            >
              {words.count(value.length, max)}
            </span>
          )}
        </p>
        {value.length === 0 ? (
          <p data-slot="seat-picker-empty" className="m-0 text-muted-foreground">
            <span dir="auto" data-slot="seat-picker-empty-text">
              {words.empty}
            </span>
          </p>
        ) : (
          <ul
            data-slot="seat-picker-choice"
            className="m-0 flex list-none flex-col border-border border-t p-0"
          >
            {value.map((id, i) => {
              const seat = plan.byId.get(id);
              const zone = seat && plan.zones.get(seat.zone);
              const price = seat && priceOf(seat);
              const place = placeOf(id);
              return (
                <li
                  key={id}
                  data-slot="seat-picker-item"
                  className="flex min-w-0 items-center gap-2 border-border border-b py-2"
                >
                  <span data-slot="seat-picker-item-text" className="wrap-anywhere min-w-0 flex-1">
                    <span data-slot="seat-picker-item-place" className="block font-medium">
                      {place}
                    </span>
                    {(zone || seat?.note) && (
                      <span
                        data-slot="seat-picker-item-zone"
                        className="block text-muted-foreground text-xs"
                      >
                        {[zone?.label, seat?.note && words.note(seat.note)]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    )}
                  </span>
                  {price !== undefined && (
                    <span
                      data-slot="seat-picker-item-price"
                      className="shrink-0 tabular-nums"
                      suppressHydrationWarning
                    >
                      {write(price)}
                    </span>
                  )}
                  {!isLocked && (
                    <IconButton
                      label={words.remove(place)}
                      size="sm"
                      tooltip={false}
                      className="-me-1.5"
                      onClick={(event) => {
                        removed.current = { id, at: i };
                        toggle(id, event.nativeEvent);
                      }}
                    >
                      <XIcon />
                    </IconButton>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {sum !== null && (
          <p
            data-slot="seat-picker-total"
            className="m-0 flex items-baseline justify-between gap-3 font-semibold tabular-nums"
          >
            <span>{words.total}</span>
            <span suppressHydrationWarning>{sum}</span>
          </p>
        )}
      </div>
    );
  },
);
