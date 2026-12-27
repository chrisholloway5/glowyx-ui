"use client";

import { cn } from "cn";
import {
  Button,
  buttonVariants,
  Callout,
  CalloutActions,
  CalloutContent,
  formatDate,
  formatMoney,
  formatTimeOfDay,
  Link,
  MoneyProvider,
  PayButton,
  type PayStatus,
  SegmentedControl,
  SegmentedControlItem,
  toWallTime,
  useAnnounce,
  useLeaveGuard,
  useNow,
  type WeeklyHours,
} from "glowyx-ui";
import { BikeIcon, ClockIcon, CreditCardIcon, HandCoinsIcon, StoreIcon } from "lucide-react";
import { useEffect, useRef, useState, version } from "react";
import {
  type FoodMethod,
  type FoodUsual,
  at as ourAt,
  collection as ourCollection,
  currency as ourCurrency,
  delivery as ourDelivery,
  fees as ourFees,
  hours as ourHours,
  labels as ourLabels,
  lines as ourLines,
  locale as ourLocale,
  menuHref as ourMenuHref,
  methods as ourMethods,
  notes as ourNotes,
  phone as ourPhone,
  places as ourPlaces,
  tips as ourTips,
  usual as ourUsual,
} from "./food-checkout-data";
import { useLate } from "./food-checkout-late";
import { openOrders } from "./food-checkout-open";
import { FoodDishes, FoodSummary } from "./food-checkout-order";
import { FoodPart, PaymentFields, PlaceFields, TimeFields, TipFields } from "./food-checkout-parts";
import { pretendToOrder } from "./food-checkout-sample";
import {
  type FoodFee,
  type FoodLine,
  type FoodPlace,
  type FoodTip,
  type FoodWay,
  noTip,
  notesFor,
  sumsOf,
  timesFor,
} from "./food-checkout-sums";

export type FoodCheckoutLabels = typeof ourLabels;

/** What is ordered. There is nothing of a card in it. */
export interface FoodOrder {
  /**
   * A second try after a lost answer has the same, so that your kitchen knows that it has the order. So has the
   * same order after a reload, for an hour.
   */
  id: string;
  way: FoodWay;
  lines: readonly FoodLine[];
  /** Where it goes. `null` for an order that is collected. */
  place: Omit<FoodPlace, "id" | "name"> | null;
  name: string;
  /** For the rider. An order that is collected has none. */
  phone?: string;
  note?: string;
  /** Where it is left, if nobody is to ring. */
  leaveAt?: string;
  /** The moment that was chosen, or `null` for as soon as possible. */
  time: string | null;
  tip: string;
  /** The `value` of the way to pay. */
  method: string;
  /** What the guest pays with in cash, if that isn't the sum. */
  changeFor?: string;
  /** The sum on the button, for you to compare with yours. */
  total: string;
}

/** A dish that takes the place of one that has run out. With the `id` of one that is ordered already it is added to that. */
export type FoodInstead = Pick<FoodLine, "id" | "name" | "changes" | "price">;

export type FoodAnswer =
  | {
      ok: true;
      /** The number of the order, which people say on the phone. */
      number?: string | undefined;
      /** When it will be there, as a moment. Default: what the page said. */
      at?: string | undefined;
      /** The page that follows it. */
      href?: string | undefined;
    }
  | {
      ok: false;
      /** What has run out, by the `id` of its line, and what you would cook in its place. */
      gone?: readonly { line: string; instead?: FoodInstead | undefined }[] | undefined;
      /** How long it takes now, in minutes. */
      minutes?: number | undefined;
      /** The payment was refused. */
      declined?: boolean | undefined;
      /** Words of your own. */
      message?: string | undefined;
    };

export interface FoodCheckoutDeskProps {
  /** What was put in on the menu. For another order give the section another `key`. */
  lines?: readonly FoodLine[] | undefined;
  menuHref?: string | undefined;
  delivery?: typeof ourDelivery | undefined;
  collection?: typeof ourCollection | undefined;
  hours?: WeeklyHours | undefined;
  /** Stands still at this moment. `null` goes by the clock. */
  at?: string | null | undefined;
  fees?: readonly FoodFee[] | undefined;
  tips?: readonly number[] | undefined;
  methods?: readonly FoodMethod[] | undefined;
  notes?: readonly number[] | undefined;
  places?: readonly FoodPlace[] | undefined;
  usual?: FoodUsual | null | undefined;
  phone?: { label: string; href: string } | null | undefined;
  /** Takes the order. Leave it out, and the last button only shows what it would do. */
  onOrder?:
    | ((order: FoodOrder, details: { signal: AbortSignal }) => Promise<FoodAnswer>)
    | undefined;
  /**
   * The start of the name under which the `id` of an order without an answer is kept until the tab is closed.
   * Nothing that somebody has ordered or written is kept. `null` keeps nothing: after a reload the same order
   * has a new `id` then.
   */
  keepAs?: string | null | undefined;
  currency?: string | undefined;
  locale?: string | undefined;
  labels?: { [Name in keyof FoodCheckoutLabels]?: FoodCheckoutLabels[Name] } | undefined;
  /** The level of the section's own title. */
  headingLevel?: 1 | 2 | 3 | 4 | undefined;
}

type PartName = "where" | "when" | "tip" | "payment";

const loadSheet = () => import("./food-checkout-sheet");
const loadOwnTip = () => import("./food-checkout-own-tip");

const MINUTE = 60_000;
/** After so long without an answer nobody knows whether the kitchen has the order, and it can be asked again. */
const PATIENCE = 30_000;

async function inTime<Answer>(ask: (signal: AbortSignal) => Promise<Answer>): Promise<Answer> {
  const stop = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, refuse) => {
    timer = setTimeout(() => {
      stop.abort();
      refuse(new Error("The kitchen gave no answer in time."));
    }, PATIENCE);
  });
  try {
    return await Promise.race([ask(stop.signal), late]);
  } finally {
    clearTimeout(timer);
  }
}
const wraps = "h-auto min-h-9 min-w-0 max-w-full whitespace-normal py-1.5 wrap-anywhere";
/** React 18 writes the attribute only for a text, React 19 only for a boolean. */
const inert = { inert: Number.parseInt(version, 10) < 19 ? "" : true } as object;

/** The parts of the order in cards, or on a phone in rows that open, and at the end what it comes to. */
export function FoodCheckoutDesk({
  lines = ourLines,
  menuHref = ourMenuHref,
  delivery = ourDelivery,
  collection = ourCollection,
  hours = ourHours,
  at = ourAt,
  fees = ourFees,
  tips = ourTips,
  methods = ourMethods,
  notes = ourNotes,
  places = ourPlaces,
  usual = ourUsual,
  phone = ourPhone,
  onOrder,
  keepAs = "food-checkout",
  currency = ourCurrency,
  locale = ourLocale,
  labels: ownLabels,
  headingLevel = 1,
}: FoodCheckoutDeskProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const level = Math.min(headingLevel + 1, 6) as 2;
  const Heading = `h${level}` as "h2";
  const { announce, region } = useAnnounce();
  const money = (amount: string) => formatMoney(amount, { currency, locale });

  const [items, setItems] = useState(lines);
  const [chosenWay, setWay] = useState<FoodWay>(usual?.way ?? "delivery");
  let way = chosenWay;
  if (!delivery) way = "collection";
  else if (!collection) way = "delivery";

  const known = places.some((one) => one.id === usual?.place) ? usual?.place : undefined;
  const [placeId, setPlaceId] = useState(known ?? (places.length > 0 ? null : "new"));
  const [draft, setDraft] = useState({ street: "", town: "", floor: "", bell: "" });
  const [person, setPerson] = useState({ name: usual?.name ?? "", phone: usual?.phone ?? "" });
  const [note, setNote] = useState("");
  const [door, setDoor] = useState<string | null>(null);

  const [isLater, setLater] = useState(false);
  const [wish, setWish] = useState<string | null>(null);
  /** What the kitchen has said it takes now. */
  const [slower, setSlower] = useState<{ way: FoodWay; minutes: number } | null>(null);

  const [tip, setTip] = useState<FoodTip>(noTip);
  const [chosenMethod, setMethod] = useState(usual?.method ?? null);
  const [change, setChange] = useState<string | null>(null);
  const [declined, setDeclined] = useState<string | null>(null);

  const [open, setOpen] = useState<PartName | null>(null);
  /** The part that couldn't be opened, or whose field for a sum of one's own couldn't be fetched. */
  const [lost, setLost] = useState<PartName | "ownTip" | null>(null);
  const lose = (what: typeof lost) => {
    setLost(what);
    announce(labels.lost);
  };
  const sheet = useLate(loadSheet, open !== null, () => {
    lose(open);
    setOpen(null);
  });
  const ownTip = useLate(loadOwnTip, "amount" in tip, () => {
    lose("ownTip");
    setTip(noTip);
  });
  const [gone, setGone] = useState<readonly { line: string; instead?: FoodInstead | undefined }[]>(
    [],
  );
  const [swapped, setSwapped] = useState("");
  const [status, setStatus] = useState<PayStatus>("idle");
  const [problem, setProblem] = useState<string | null>();
  const [placed, setPlaced] = useState<{ number?: string; time: string; href?: string }>();

  // When it is there. Before the page has woken up nobody knows the time.
  const clock = useNow({ paused: at !== null });
  const now = at === null ? clock : Date.parse(at);
  const offer = way === "delivery" ? delivery : collection;
  const minutes = slower?.way === way ? slower.minutes : (offer?.minutes ?? 0);
  const times = now === null ? null : timesFor(hours, minutes, now);
  const timeText = (moment: number | string) => {
    const wall = toWallTime(moment, hours.timeZone);
    const time = formatTimeOfDay(wall.slice(11, 16), { locale });
    const today = now === null ? "" : toWallTime(now, hours.timeZone).slice(0, 10);
    if (wall.slice(0, 10) === today) return time;
    const parts = { weekday: "long" } as const;
    return labels.onDay(formatDate(wall.slice(0, 10), { locale, parts }), time);
  };
  const first = times?.first ?? null;
  const soonText = first === null ? "" : timeText(first);
  const time = isLater ? wish : null;
  const isTimeGone =
    time !== null &&
    times !== null &&
    !times.later.includes(time) &&
    new Date(time).getTime() !== first;

  const movedText = soonText && labels.moved(soonText);
  // Said once it is more than five minutes off what was said before, and only to whoever waits for it.
  const lastSaid = useRef<{ way: FoodWay; first: number } | null>(null);
  useEffect(() => {
    if (first === null) return;
    const last = lastSaid.current;
    if (last?.way === way && Math.abs(first - last.first) <= 5 * MINUTE) return;
    lastSaid.current = { way, first };
    if (last?.way === way && !isLater) announce(movedText);
  }, [first, way, isLater, movedText, announce]);

  const least = way === "delivery" ? delivery?.least : undefined;
  const sums = sumsOf(items, { way, fees, tip, least, currency });
  const offered = methods.filter((one) => (one.way ?? way) === way);
  const method = offered.find(({ value }) => value === chosenMethod) ?? null;
  const handed = notesFor(sums.total, notes, currency);
  const isCash = way === "delivery" && method?.kind === "cash";
  const isChangeShort = isCash && change !== null && !handed.includes(change);

  const saved = places.find((one) => one.id === placeId);
  const place = placeId === "new" ? draft : saved;
  const nameOf = (line: string) => items.find((one) => one.id === line)?.name ?? "";

  let missing: { part: PartName | "gone" | null; text: string } | null = null;
  if (way === "delivery" && !(place?.street.trim() && place.town.trim())) {
    missing = { part: "where", text: labels.noPlace };
  } else if (way === "delivery" && !(person.name.trim() && person.phone.trim())) {
    missing = { part: "where", text: labels.noPerson };
  } else if (!person.name.trim()) missing = { part: "where", text: labels.noName };
  const whereMissing = missing?.text;
  const isTimeMissing = isTimeGone || (isLater && wish === null);
  const noTime = isTimeGone ? labels.noTime : labels.noWish;
  if (!missing && isTimeMissing) missing = { part: "when", text: noTime };
  if (!missing && !method) missing = { part: "payment", text: labels.noMethod };
  if (!missing && isChangeShort) missing = { part: "payment", text: labels.noChange };
  // What no field can mend comes first.
  if (times && first === null) missing = { part: null, text: labels.closedLong };
  if (sums.short) {
    const say = collection ? labels.short : labels.shortOnly;
    missing = { part: null, text: say(money(sums.short)) };
  }
  if (gone[0]) missing = { part: "gone", text: labels.goneOpen(nameOf(gone[0].line)) };
  if (items.length === 0) missing = { part: null, text: labels.nothing };

  const show = (part: PartName | null) => {
    setLost(null);
    setOpen(part);
  };
  const goneTitle = useRef<HTMLHeadingElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const lead = () => {
    if (missing?.part === "gone") goneTitle.current?.focus();
    if (!missing?.part || missing.part === "gone") return;
    const part = root.current?.querySelector(`[data-part=${missing.part}]`);
    const row = part?.querySelector<HTMLElement>("[data-row]");
    // On a phone the part is a row that opens, and else its first field that is wrong takes the focus.
    if (row?.checkVisibility?.()) show(missing.part);
    else if (missing.part === "where") part?.querySelector("form")?.requestSubmit();
    else part?.querySelector<HTMLElement>("[role=radio][tabindex='0'], [role=radio]")?.focus();
  };

  const orders = openOrders(keepAs);
  /** Asked again after a lost answer, with the same `id`, and with the time that the page said as it was sent. */
  const attempt = useRef<{ order: FoodOrder; there: string } | null>(null);
  const ask = async ({ order, there }: { order: FoodOrder; there: string }) => {
    const answer = await inTime((signal) => (onOrder ?? pretendToOrder)(order, { signal }));
    if (answer.ok) {
      orders.end(order.id);
      const { number, href } = answer;
      setPlaced({
        ...(number !== undefined && { number }),
        ...(href !== undefined && { href }),
        time: answer.at === undefined ? there : timeText(answer.at),
      });
      return "paid" as const;
    }
    // From here on the kitchen has said no. One that says neither is asked again.
    attempt.current = null;
    orders.end(order.id);
    const lost = (answer.gone ?? []).filter(({ line }) =>
      order.lines.some(({ id }) => id === line),
    );
    setGone(lost);
    // It is told above the parts, where the focus goes, and not a second time at the button.
    if (lost.length > 0) announce(lost.map(({ line }) => labels.gone(nameOf(line))).join(" "));
    const said: string[] = [];
    if (answer.declined) {
      setDeclined(order.method);
      said.push(labels.declined);
    }
    if (answer.minutes !== undefined && now !== null) {
      setSlower({ way: order.way, minutes: answer.minutes });
      const later = timesFor(hours, answer.minutes, now).first;
      if (later !== null) {
        lastSaid.current = { way: order.way, first: later };
        said.push(labels.moved(timeText(later)));
      }
    }
    setProblem(answer.message ?? (said.join(" ") || (lost.length > 0 ? null : undefined)));
    return "failed" as const;
  };
  const send = async () => {
    if (!method) return;
    const { street, town, floor, bell } = place ?? {};
    const full = (text: string | undefined) => text?.trim() || undefined;
    const wish: Omit<FoodOrder, "id"> = {
      way,
      lines: items,
      place:
        way === "delivery" && street && town
          ? {
              street: street.trim(),
              town: town.trim(),
              ...(full(floor) && { floor: full(floor) as string }),
              ...(full(bell) && { bell: full(bell) as string }),
            }
          : null,
      name: person.name.trim(),
      ...(way === "delivery" && { phone: person.phone.trim() }),
      ...(way === "delivery" && full(note) && { note: full(note) as string }),
      ...(way === "delivery" && door !== null && { leaveAt: door.trim() }),
      time,
      tip: sums.tip,
      method: method.value,
      ...(isCash && change !== null && { changeFor: change }),
      total: sums.total,
    };
    const order = { id: orders.begin(wish), ...wish };
    attempt.current = { order, there: time === null ? soonText : timeText(time) };
    setProblem(undefined);
    setDeclined(null);
    setSwapped("");
    return (await ask(attempt.current)) === "paid" ? undefined : { error: labels.send.failed };
  };

  // Whoever leaves now would order a second time, with another `id`.
  const isLocked = status === "pending" || status === "unclear";
  useLeaveGuard(isLocked, { links: false });

  const decide = (line: string, instead?: FoodInstead) => {
    const name = nameOf(line);
    const more = items.find((one) => one.id === line)?.quantity ?? 0;
    const isThere = items.some(({ id }) => id !== line && id === instead?.id);
    setItems(
      items.flatMap((one) => {
        if (one.id === line) return instead && !isThere ? [{ ...instead, quantity: more }] : [];
        return one.id === instead?.id
          ? [{ ...one, ...instead, quantity: one.quantity + more }]
          : [one];
      }),
    );
    setGone(gone.filter((one) => one.line !== line));
    setSwapped(instead ? labels.taken(instead.name) : labels.out(name));
    // What the button said is settled, and it can be pressed again.
    setStatus("idle");
    setProblem(undefined);
  };
  const hasGone = gone.length > 0;
  const swappedText = useRef<HTMLParagraphElement>(null);
  const wasGone = useRef(false);
  // The button that was pressed is no longer there, so the focus goes to what has come of it.
  useEffect(() => {
    if (gone.length > 0) goneTitle.current?.focus();
    else if (wasGone.current) swappedText.current?.focus();
    wasGone.current = gone.length > 0;
  }, [gone]);

  const thanks = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (placed) thanks.current?.focus();
  }, [placed]);

  const ring = phone && (
    <Link href={phone.href} className="whitespace-nowrap">
      <bdi dir="ltr">{phone.label}</bdi>
    </Link>
  );
  const dishes = <FoodDishes {...{ lines: items, menuHref, currency, locale, labels }} />;
  const summary = { sums, currency, locale, labels, level };

  if (placed) {
    return (
      <div data-placed="" className="grid min-w-0 max-w-2xl grid-cols-1 justify-items-start gap-4">
        <Heading
          ref={thanks}
          tabIndex={-1}
          className="m-0 font-semibold text-2xl/8 tracking-tight outline-none wrap-anywhere"
        >
          {labels.thanks}
        </Heading>
        <p className="m-0 text-pretty">
          {way === "delivery" ? labels.arrives(placed.time) : labels.ready(placed.time)}
          {placed.number && ` ${labels.number(placed.number)}`}
        </p>
        {!onOrder && <p className="m-0 text-muted-foreground text-sm">{labels.sample}</p>}
        {placed.href && (
          <a href={placed.href} className={cn(buttonVariants(), wraps)}>
            {labels.follow}
          </a>
        )}
      </div>
    );
  }

  const row = {
    where:
      whereMissing ??
      (way === "delivery"
        ? [place?.street, place?.floor].filter((text) => text?.trim()).join(", ")
        : collection?.address),
    when: isTimeMissing
      ? noTime
      : time !== null
        ? timeText(time)
        : [labels.soon, soonText && labels.about(soonText)].filter(Boolean).join(", "),
    tip: Number(sums.tip) > 0 ? money(sums.tip) : labels.noTip,
    payment: !method
      ? labels.noMethod
      : [method.title, isCash && change !== null && labels.change(money(change))]
          .filter(Boolean)
          .join(", "),
  };
  const part = (name: PartName) => ({
    name,
    value: row[name],
    isMissing: missing?.part === name,
    level,
    labels,
    Sheet: sheet.part?.FoodSheet,
    isOpen: open === name && sheet.isReady,
    isSlow: open === name && sheet.isSlow,
    isLost: lost === name,
    onNear: sheet.fetch,
    onOpenChange: (isOpen: boolean) => show(isOpen ? name : null),
  });

  return (
    <MoneyProvider currency={currency} locale={locale}>
      <p className="m-0 hidden noscript:block">
        {labels.noScript} {ring}
      </p>
      <div
        ref={root}
        className="grid min-w-0 grid-cols-1 gap-6 noscript:hidden @5xl/section:grid-cols-[minmax(0,1fr)_22rem] @5xl/section:items-start @5xl/section:gap-x-10"
      >
        <div
          className={cn(
            "grid min-w-0 grid-cols-1 content-start gap-4",
            // It takes no press now, and shows it.
            status === "unclear" && "opacity-60",
          )}
          {...(isLocked ? inert : undefined)}
        >
          <FoodSummary {...summary} isFolded className="@5xl/section:hidden">
            {dishes}
          </FoodSummary>
          {hasGone && (
            <Callout tone="warning" toneLabel={null}>
              <Heading
                ref={goneTitle}
                tabIndex={-1}
                className="m-0 font-semibold text-base outline-none"
              >
                {labels.goneTitle}
              </Heading>
              {gone.map(({ line, instead }) => (
                <div key={line} className="grid min-w-0 grid-cols-1 gap-2 pt-1">
                  <CalloutContent>{labels.gone(nameOf(line))}</CalloutContent>
                  <CalloutActions className="flex-wrap">
                    {instead && (
                      <Button size="sm" className={wraps} onClick={() => decide(line, instead)}>
                        {labels.instead(instead.name, money(instead.price))}
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className={wraps}
                      onClick={() => decide(line)}
                    >
                      {labels.leaveOut(nameOf(line))}
                    </Button>
                  </CalloutActions>
                </div>
              ))}
            </Callout>
          )}
          {swapped && (
            <p ref={swappedText} tabIndex={-1} className="m-0 text-sm outline-none">
              {swapped}
            </p>
          )}
          {delivery && collection && (
            <SegmentedControl
              aria-label={labels.way}
              value={way}
              onValueChange={(next: FoodWay) => setWay(next)}
              fullWidth
              className="@2xl/section:w-fit"
            >
              <SegmentedControlItem value="delivery">{labels.delivery}</SegmentedControlItem>
              <SegmentedControlItem value="collection">{labels.collection}</SegmentedControlItem>
            </SegmentedControl>
          )}
          <div className="grid min-w-0 grid-cols-1 divide-y divide-border rounded-xl border border-border bg-card text-card-foreground @2xl/section:gap-4 @2xl/section:divide-y-0 @2xl/section:rounded-none @2xl/section:border-0 @2xl/section:bg-transparent">
            <FoodPart
              {...part("where")}
              title={way === "delivery" ? labels.where : labels.whereCollect}
              icon={way === "delivery" ? BikeIcon : StoreIcon}
            >
              <PlaceFields
                {...{ way, places, placeId, draft, person, note, door, collection, labels }}
                onPlaceId={setPlaceId}
                onDraft={(more) => setDraft({ ...draft, ...more })}
                onPerson={(more) => setPerson({ ...person, ...more })}
                onNote={setNote}
                onDoor={setDoor}
              />
            </FoodPart>
            <FoodPart {...part("when")} title={labels.when} icon={ClockIcon}>
              <TimeFields
                {...{ times, isLater, wish, timeText, locale, labels }}
                timeZone={hours.timeZone}
                isGone={isTimeGone}
                onLater={setLater}
                onWish={setWish}
              />
            </FoodPart>
            {way === "delivery" && tips.length > 0 && (
              <FoodPart {...part("tip")} title={labels.tip} icon={HandCoinsIcon}>
                <TipFields
                  {...{ tips, tip, currency, locale, labels }}
                  OwnTip={ownTip.part?.FoodOwnTip}
                  isLost={lost === "ownTip"}
                  onNear={ownTip.fetch}
                  dishes={sums.dishes}
                  onTip={(next) => {
                    setLost(null);
                    setTip(next);
                  }}
                />
              </FoodPart>
            )}
            <FoodPart {...part("payment")} title={labels.payment} icon={CreditCardIcon}>
              <PaymentFields
                {...{ methods: offered, declined, change, locale, currency, labels }}
                method={method?.value ?? null}
                notes={handed}
                hasCash={isCash}
                onMethod={setMethod}
                onChange={setChange}
              />
            </FoodPart>
          </div>
        </div>
        <div className="contents @5xl/section:sticky @5xl/section:top-[calc(var(--glowyx-inset-top,0px)+1.5rem)] @5xl/section:grid @5xl/section:min-w-0 @5xl/section:grid-cols-1 @5xl/section:gap-4 @5xl/section:rounded-xl @5xl/section:border @5xl/section:border-border @5xl/section:bg-card @5xl/section:p-5 @5xl/section:text-card-foreground">
          <FoodSummary {...summary}>
            <div className="hidden @5xl/section:block">{dishes}</div>
          </FoodSummary>
          <div className="sticky bottom-(--glowyx-inset-bottom,0px) z-10 min-w-0 border-border border-t bg-background py-3 @2xl/section:static @2xl/section:border-0 @2xl/section:bg-transparent @2xl/section:p-0">
            <PayButton
              type="button"
              action="order"
              amount={sums.total}
              status={status}
              onStatusChange={(next, { error }) => {
                setStatus(next);
                if (error !== undefined) console.error(error);
              }}
              message={status === "error" ? problem : undefined}
              blocked={missing?.text}
              onBlockedPress={lead}
              onPay={send}
              onCheck={async () => (attempt.current ? ask(attempt.current) : "unclear")}
              labels={labels.send}
            />
          </div>
          {ring && (
            <p className="m-0 text-muted-foreground text-sm">
              {labels.ring} {ring}
            </p>
          )}
        </div>
      </div>
      {region}
    </MoneyProvider>
  );
}
