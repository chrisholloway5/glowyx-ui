import {
  addDays,
  formatDate,
  formatTimeOfDay,
  type InstantLike,
  type OrderStep,
  type PlainDate,
  shipmentStatus,
  type TimeZoneId,
  toWallTime,
} from "glowyx-ui";
import type { labels as ourLabels, TrackedParcel, TrackedState } from "./order-tracking-data";

type Labels = typeof ourLabels;

interface Clock {
  /** When the server asked the carrier. */
  asOf: InstantLike;
  timeZone: TimeZoneId;
  locale: string;
  labels: Labels;
}

const parts = { weekday: "long", day: "numeric", month: "long" } as const;

/** "today", "tomorrow" or "Tuesday, 13 January". */
export function dayOf(date: PlainDate, { asOf, timeZone, locale, labels }: Clock): string {
  const today = toWallTime(asOf, timeZone).slice(0, 10) as PlainDate;
  if (date === today) return labels.today;
  if (date === addDays(today, 1)) return labels.tomorrow;
  return formatDate(date, { locale, parts });
}

/** "13:02", with the day when that isn't the day of the parcel's news. */
export function momentOf({ asOf, timeZone, locale }: Clock): string {
  return formatDate(toWallTime(asOf, timeZone), {
    locale,
    parts: { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" },
  });
}

/** The title of a parcel: its day first, since that is what people came for. */
export function headlineOf(parcel: TrackedParcel, clock: Clock): { title: string; note: string } {
  const { labels, locale } = clock;
  const { state, arrives, window, promised, pickup, events } = parcel;
  const now = toWallTime(clock.asOf, clock.timeZone);
  const today = now.slice(0, 10);
  const [first, last] = typeof arrives === "string" ? [arrives, arrives] : (arrives ?? []);
  const own = parcel.next?.text ?? labels.next[state];

  if (state === "delivered") {
    // Of several days on which it might have come, its last news says which it was.
    const at = events[0]?.at.slice(0, 10) as PlainDate | undefined;
    const day = first === last ? (first ?? at) : (at ?? last);
    return {
      title: day ? labels.delivered(dayOf(day, clock)) : labels.titles.delivered,
      note: own,
    };
  }
  if (state === "ready-for-pickup") {
    const { until } = pickup ?? {};
    return { title: until ? labels.collect(dayOf(until, clock)) : labels.titles[state], note: own };
  }
  const isComing = state === "announced" || state === "shipped" || state === "out-for-delivery";
  const isWaiting = state === "preparing" || state === "customs" || state === "delivery-failed";
  if (!first || !last || !(isComing || isWaiting))
    return { title: labels.titles[state], note: own };

  // The day has gone by: an old promise at the top of the page would be a lie.
  if (last < today) {
    const was = labels.promised(dayOf(promised ?? last, clock));
    return {
      title: isComing ? labels.lateUnknown : labels.titles[state],
      note: [isComing && was, own].filter(Boolean).join(" "),
    };
  }
  const time = (one: string) => formatTimeOfDay(one as `${number}:${number}`, { locale });
  const day =
    first === last ? dayOf(first, clock) : labels.range(dayOf(first, clock), dayOf(last, clock));
  // Hours that are over are no promise any more, though the day still is.
  const isOpen = window && !(last === today && window[1] <= now.slice(11));
  const when = isOpen ? `${day}, ${labels.between(time(window[0]), time(window[1]))}` : day;
  const isLate = promised !== undefined && promised < first;
  const title = isLate ? labels.late(when) : labels.arrives(when);
  // What holds it up comes before the day, and the day stands below.
  if (isWaiting) return { title: labels.titles[state], note: [`${title}.`, own].join(" ").trim() };
  return {
    title,
    note: [isLate && labels.promised(dayOf(promised, clock)), own].filter(Boolean).join(" "),
  };
}

/** The steps of its way, for Delivery Tracker. What went wrong stands in its place in the line. */
export function wayOf(
  { state, pickup }: TrackedParcel,
  labels: Labels,
): { steps: OrderStep[]; current: string | null } {
  const { announced, customs, returned, lost, ...shipment } = labels.steps;
  const words = { shipment, collected: labels.collected };
  const sent = (current: string) => ({
    ...shipmentStatus({ status: "shipped", pickup }, words),
    current,
  });
  const step = (id: TrackedState, label: string, failed = false): OrderStep => ({
    id,
    label,
    ...(failed && { status: "failed" as const }),
  });
  if (state === "announced") {
    const { steps } = sent(state);
    return {
      steps: [...steps.slice(0, 1), step(state, announced), ...steps.slice(1)],
      current: state,
    };
  }
  if (state === "customs") {
    const { steps } = sent(state);
    return {
      steps: [...steps.slice(0, 2), step(state, customs), ...steps.slice(2)],
      current: state,
    };
  }
  if (state === "returned" || state === "lost") {
    const { steps } = sent(state);
    // The way ends here: that it is delivered one day isn't a step that is still to come.
    return {
      steps: [...steps.slice(0, 2), step(state, state === "lost" ? lost : returned, true)],
      current: state,
    };
  }
  const { steps, current } = shipmentStatus({ status: state, pickup }, words);
  return { steps, current };
}

const attention: readonly TrackedState[] = [
  "lost",
  "delivery-failed",
  "ready-for-pickup",
  "returned",
];

/** When it came, as far as anybody knows. */
const cameAt = ({ arrives, events }: TrackedParcel) =>
  Date.parse(events[0]?.at ?? (typeof arrives === "string" ? arrives : arrives?.[1]) ?? "") || 0;

/**
 * Which parcel is shown first: one that somebody has to do something about, else the next to come, else the last
 * that came.
 */
export function firstOf(parcels: readonly TrackedParcel[]): TrackedParcel | undefined {
  return (
    parcels.find(({ state }) => attention.includes(state)) ??
    parcels.find(({ state }) => state === "out-for-delivery") ??
    parcels.find(({ state }) => state !== "delivered") ??
    [...parcels].sort((a, b) => cameAt(b) - cameAt(a))[0]
  );
}

/** Whether it is worth asking the carrier again by itself. */
export const isOut = ({ parcels }: { parcels: readonly TrackedParcel[] }) =>
  parcels.some(({ state }) => state === "out-for-delivery");
