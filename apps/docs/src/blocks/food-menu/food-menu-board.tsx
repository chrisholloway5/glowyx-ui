"use client";

import { cn } from "cn";
import {
  type Allergen,
  type AllergenChoice,
  AllergenFilter,
  allergenCount,
  allergenFit,
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  formatDate,
  formatMoney,
  formatTimeOfDay,
  InlineMessage,
  Link,
  openingState,
  SearchField,
  SegmentedControl,
  SegmentedControlItem,
  StickyBar,
  toWallTime,
  useAnnounce,
  useNow,
  useScrollSpy,
  type WeeklyHours,
} from "glowyx-ui";
import { CheckIcon, ShoppingBasketIcon, SlidersHorizontalIcon } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { FoodMenuCart } from "./food-menu-cart";
import {
  type MenuCourse,
  type MenuDish,
  allergens as ourAllergens,
  at as ourAt,
  collection as ourCollection,
  courses as ourCourses,
  currency as ourCurrency,
  delivery as ourDelivery,
  diets as ourDiets,
  hours as ourHours,
  labels as ourLabels,
  last as ourLast,
  locale as ourLocale,
  phone as ourPhone,
} from "./food-menu-data";
import { FoodMenuDish } from "./food-menu-dish";
import { useLateWindows } from "./food-menu-late";
import {
  containsOf,
  isServed,
  keyOf,
  type MenuLine,
  type MenuWay,
  obstacleOf,
  placeOf,
  sumsOf,
} from "./food-menu-order";

/** What you get when somebody goes on: only what can be cooked and brought now. */
export interface MenuOrder {
  way: MenuWay;
  lines: readonly MenuLine[];
  /** With the delivery. Work it out again on your server. */
  total: string;
  /** When the kitchen opens, for an order that comes in before: an ISO text, or `null` for now. */
  from: string | null;
}

export interface FoodMenuBoardProps {
  courses?: readonly MenuCourse[] | undefined;
  /** What the guest had last time, or `null`. */
  last?: readonly MenuLine[] | null | undefined;
  /** The order, when you keep it yourself. */
  lines?: readonly MenuLine[] | undefined;
  onLinesChange?: ((lines: readonly MenuLine[]) => void) | undefined;
  /** Takes the order. A sentence that it gives back says why it couldn't. */
  onOrder?: ((order: MenuOrder) => string | undefined | Promise<string | undefined>) | undefined;
  hours?: WeeklyHours | undefined;
  /** Stands still at this moment. `null` goes by the clock. */
  at?: string | null | undefined;
  delivery?: typeof ourDelivery | undefined;
  collection?: typeof ourCollection | undefined;
  phone?: { label: string; href: string } | null | undefined;
  /** The most of one dish. Default 20. */
  most?: number | undefined;
  allergens?: readonly Allergen[] | undefined;
  diets?: readonly Allergen[] | undefined;
  currency?: string | undefined;
  locale?: string | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  /** The level of the section's own title. Those of the courses are one below. */
  headingLevel?: 1 | 2 | 3 | 4 | undefined;
}

const nothing: AllergenChoice = { without: [], diets: [] };
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** The menu with its search and its courses, and the order beside it. */
export function FoodMenuBoard({
  courses = ourCourses,
  last = ourLast,
  lines: givenLines,
  onLinesChange,
  onOrder,
  hours = ourHours,
  at = ourAt,
  delivery = ourDelivery,
  collection = ourCollection,
  phone = ourPhone,
  most = 20,
  allergens = ourAllergens,
  diets = ourDiets,
  currency = ourCurrency,
  locale = ourLocale,
  labels: ownLabels,
  headingLevel = 2,
}: FoodMenuBoardProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const id = useId();
  const Heading = `h${headingLevel + 1}` as "h3";
  const [ownLines, setOwnLines] = useState<readonly MenuLine[]>([]);
  const lines = givenLines ?? ownLines;
  const [chosenWay, setWay] = useState<MenuWay>("delivery");
  let way = chosenWay;
  if (!delivery) way = "collection";
  else if (!collection) way = "delivery";
  const [query, setQuery] = useState("");
  const [choice, setChoice] = useState(nothing);
  /** The dish whose sizes are open, by its id: what it is may change meanwhile. */
  const [open, setOpen] = useState<string | null>(null);
  const [isOrderOpen, setOrderOpen] = useState(false);
  const [isRepeated, setRepeated] = useState(false);
  const [isSending, setSending] = useState(false);
  const [answer, setAnswer] = useState<{ text: string; isFine: boolean } | null>(null);
  const { announce, region } = useAnnounce();
  /** What couldn't be fetched: the id of a dish, or `true` for the order. */
  const [missing, setMissing] = useState<string | true | null>(null);
  const late = useLateWindows(open !== null || isOrderOpen, () => {
    setMissing(open ?? true);
    setOpen(null);
    setOrderOpen(false);
    announce(labels.lost);
  });
  const noWindow = (
    <InlineMessage tone="error" toneLabel={null}>
      {labels.lost}
    </InlineMessage>
  );

  // What the clock of the kitchen says. Before the page has woken up nobody knows it.
  const now = useNow({ now: at, paused: at !== null });
  const time = now === null ? null : toWallTime(now, hours.timeZone).slice(11, 16);
  const state = now === null ? null : openingState(hours, now);
  const timeText = (value: string) => formatTimeOfDay(value, { locale });
  let status = "";
  if (state && now !== null) {
    const change = state.changesAt && toWallTime(state.changesAt, hours.timeZone);
    const isToday = change?.slice(0, 10) === toWallTime(now, hours.timeZone).slice(0, 10);
    if (!change) status = state.open ? "" : labels.closedLong;
    else if (state.open) status = labels.open(timeText(change));
    else {
      const parts = { weekday: "long", hour: "numeric", minute: "2-digit" } as const;
      status = labels.closed(isToday ? timeText(change) : formatDate(change, { locale, parts }));
    }
  }

  const money = (amount: string) => formatMoney(amount, { currency, locale });
  const namesOf = (list: readonly Allergen[], ids: readonly string[]) =>
    list
      .filter((one) => ids.includes(one.id))
      .map(({ label }) => label.toLowerCase())
      .join(", ");
  // What is ordered while the kitchen is closed is made when it opens, so that hour counts.
  const madeAt =
    state && !state.open && state.changesAt
      ? toWallTime(state.changesAt, hours.timeZone).slice(11, 16)
      : time;
  const obstacle = (line: MenuLine) => obstacleOf(courses, line, { time: madeAt, way });
  const servedText = (course: MenuCourse, say: (start: string, end: string) => string) =>
    course.served ? say(timeText(course.served.start), timeText(course.served.end)) : "";

  const why = { gone: labels.gone, soldOut: labels.soldOut, collectOnly: labels.collectOnly };
  /** Why a line can't come along, or `""`. */
  const reasonFor = (line: MenuLine): string => {
    const problem = obstacle(line);
    if (problem !== "notNow") return problem ? why[problem] : "";
    const course = placeOf(courses, line)?.course;
    return course ? servedText(course, labels.notNow) : "";
  };
  /** What the guest leaves out and a line has all the same, or may have. */
  const warningsOf = (line: MenuLine): string[] => {
    const dish = placeOf(courses, line)?.dish;
    if (!dish || choice.without.length === 0) return [];
    const { contains, isWhole } = containsOf(dish, line.choices);
    const fit = allergenFit({ contains, traces: dish.traces }, { without: choice.without });
    const isKnown = contains.length + fit.traces.length > 0;
    return [
      fit.contains.length > 0 && labels.contains(namesOf(allergens, fit.contains)),
      fit.traces.length > 0 && labels.mayContain(namesOf(allergens, fit.traces)),
      !isWhole && (isKnown ? labels.moreUnknown : labels.notStated),
    ].filter((text) => text !== false);
  };

  /** Why the filter leaves a dish out, or `null` where it fits. */
  const reasonOf = (dish: MenuDish): string | null => {
    const { verdict, contains, traces, diets: unsuited } = allergenFit(dish, choice);
    if (verdict === "fits") return null;
    if (verdict === "unknown") return labels.notStated.toLowerCase();
    return [
      namesOf(allergens, contains),
      traces.length > 0 && labels.traces(namesOf(allergens, traces)),
      unsuited.length > 0 && labels.unsuited(namesOf(diets, unsuited)),
    ]
      .filter(Boolean)
      .join(", ");
  };
  const words = plain(query.trim());
  const found = courses.flatMap((course) => {
    const dishes = course.dishes.filter(({ name, description = "" }) =>
      plain(`${name} ${description}`).includes(words),
    );
    const left = dishes.flatMap((dish) => {
      const reason = reasonOf(dish);
      return reason === null ? [] : [labels.hiddenDish(dish.name, reason)];
    });
    const shown = dishes.filter((dish) => reasonOf(dish) === null);
    return dishes.length > 0 ? [{ course, shown, left }] : [];
  });
  const all = courses.flatMap(({ dishes }) => dishes);
  const isLeavingOut = choice.without.length + (choice.diets?.length ?? 0);
  const used = new Set(
    all.flatMap(({ contains = [], traces = [], groups = [] }) => [
      ...contains,
      ...traces,
      ...groups.flatMap(({ options }) => options.flatMap((option) => option.contains ?? [])),
    ]),
  );

  // The order holds what can come along, and shows the rest beside it.
  const good = lines.filter((line) => !obstacle(line));
  const sums = sumsOf(courses, good, way === "delivery" ? delivery : null, currency);
  const change = (next: readonly MenuLine[]) => {
    setOwnLines(next);
    onLinesChange?.(next);
    setAnswer(null);
  };
  const add = (more: readonly MenuLine[]) => {
    const next = [...lines];
    for (const line of more) {
      const same = next.findIndex((one) => keyOf(one) === keyOf(line));
      const before = next[same];
      if (before) {
        const quantity = Math.min(most, before.quantity + line.quantity);
        next[same] = { ...before, quantity };
      } else next.push(line);
    }
    change(next);
    return sumsOf(
      courses,
      next.filter((line) => !obstacle(line)),
      way === "delivery" ? delivery : null,
      currency,
    );
  };
  const addOne = (line: MenuLine) => {
    const { total } = add([line]);
    const name = placeOf(courses, line)?.dish.name ?? "";
    // It may have run out while its sizes were open.
    const reason = reasonFor(line);
    announce(
      reason
        ? `${labels.hiddenDish(name, reason.toLowerCase())}. ${labels.notOrdered}`
        : labels.added(name, money(total)),
    );
  };

  const send = async () => {
    if (isSending) return;
    if (state && !state.open && !state.changesAt) {
      setAnswer({ text: labels.closedLong, isFine: false });
      return;
    }
    if (sums.count === 0 || sums.short) {
      setAnswer({
        text: sums.short ? labels.short(money(sums.short)) : labels.empty,
        isFine: false,
      });
      return;
    }
    setSending(true);
    const from = state && !state.open ? state.changesAt : null;
    try {
      const problem = await onOrder?.({ way, lines: good, total: sums.total, from });
      if (problem) setAnswer({ text: problem, isFine: false });
      else setAnswer(onOrder ? null : { text: labels.sample, isFine: true });
    } catch {
      setAnswer({ text: labels.failed, isFine: false });
    }
    setSending(false);
  };

  const { active, goTo } = useScrollSpy({
    ids: found.map(({ course }) => course.id),
    hash: "replace",
  });
  const row = useRef<HTMLUListElement>(null);
  const isHeld = useRef(false);
  // Brings the marked course into the row, which must move neither the page nor under a finger.
  // biome-ignore lint/correctness/useExhaustiveDependencies: it moves when another course is marked
  useEffect(() => {
    const list = row.current;
    const link = list?.querySelector("[aria-current=location]");
    if (!list || !link || isHeld.current) return;
    const [outer, inner] = [list.getBoundingClientRect(), link.getBoundingClientRect()];
    list.scrollBy({ left: inner.left + inner.width / 2 - outer.left - outer.width / 2 });
  }, [active]);

  const before = (last ?? []).map((line) => ({
    line,
    name: placeOf(courses, line)?.dish.name ?? line.dish,
    reason: reasonFor(line),
  }));
  const again = before.filter(({ reason }) => !reason);
  const lost = before.flatMap(({ name, reason }) =>
    reason ? [labels.hiddenDish(name, reason.toLowerCase())] : [],
  );
  const withWarning = (line: MenuLine, name: string) => {
    const warning = warningsOf(line).join(", ");
    return warning ? labels.hiddenDish(name, warning.toLowerCase()) : name;
  };

  const cart = (title: ReactNode) => (
    <FoodMenuCart
      title={title}
      courses={courses}
      lines={lines}
      onChange={change}
      sums={sums}
      way={way}
      obstacleOf={obstacle}
      warningOf={(line) => warningsOf(line).join(". ")}
      timeOf={(course) => servedText(course, labels.notNow)}
      onSend={() => void send()}
      isSending={isSending}
      answer={answer}
      most={most}
      currency={currency}
      locale={locale}
      labels={labels}
    />
  );
  const facts =
    way === "delivery" && delivery
      ? [
          delivery.time,
          labels.fee(money(delivery.fee), delivery.freeFrom && money(delivery.freeFrom)),
          delivery.least && labels.least(money(delivery.least)),
        ].filter(Boolean)
      : [collection?.time].filter(Boolean);
  const ring = phone && (
    <Link href={phone.href} className="whitespace-nowrap">
      <bdi dir="ltr">{phone.label}</bdi>
    </Link>
  );

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only fetches what a press will open
    <div
      className="grid min-w-0 grid-cols-1 gap-y-6"
      onPointerEnter={late.fetch}
      onFocus={late.fetch}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-3">
        {delivery && collection && (
          <SegmentedControl
            aria-label={labels.way}
            value={way}
            onValueChange={(next: MenuWay) => {
              setWay(next);
              setAnswer(null);
            }}
            className="noscript:hidden"
          >
            <SegmentedControlItem value="delivery">{labels.delivery}</SegmentedControlItem>
            <SegmentedControlItem value="collection">{labels.collection}</SegmentedControlItem>
          </SegmentedControl>
        )}
        <ul className="m-0 flex min-w-0 list-none flex-wrap gap-x-4 gap-y-1 p-0 text-sm">
          {status && (
            <li className="font-medium" suppressHydrationWarning>
              {status}
            </li>
          )}
          {facts.map((fact) => (
            <li key={fact} className="text-muted-foreground tabular-nums" suppressHydrationWarning>
              {fact}
            </li>
          ))}
        </ul>
      </div>
      <p className="m-0 hidden noscript:block">
        {labels.ring} {ring}
      </p>
      {before.length > 0 && (
        <section
          aria-labelledby={`${id}-again`}
          className="flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl border border-border bg-card p-4 text-card-foreground noscript:hidden"
        >
          <div className="grid min-w-0 flex-[1_1_18rem] gap-1 text-sm">
            <Heading id={`${id}-again`} className="m-0 font-medium">
              {labels.again}
            </Heading>
            {again.length > 0 && (
              <p className="m-0 text-muted-foreground">
                {again
                  .map(({ line, name }) => `${line.quantity} × ${withWarning(line, name)}`)
                  .join(", ")}
              </p>
            )}
            {lost.length > 0 && (
              <p suppressHydrationWarning className="m-0">
                {labels.missingNow} {lost.join(", ")}
              </p>
            )}
          </div>
          {again.length > 0 && (
            <Button
              variant="outline"
              aria-disabled={isRepeated || undefined}
              onClick={() => {
                if (isRepeated) return;
                setRepeated(true);
                add(again.map(({ line }) => line));
                announce(labels.repeated);
              }}
            >
              {isRepeated && <CheckIcon aria-hidden="true" />}
              {isRepeated ? labels.repeated : labels.repeat}
            </Button>
          )}
        </section>
      )}
      <Collapsible className="grid min-w-0 grid-cols-1 gap-3 noscript:hidden">
        <div className="flex min-w-0 flex-wrap gap-3">
          <SearchField
            aria-label={labels.search}
            placeholder={labels.search}
            clearLabel={labels.clearSearch}
            value={query}
            onValueChange={(next) => setQuery(next)}
            className="min-w-0 flex-[1_1_14rem]"
          />
          <CollapsibleTrigger
            render={
              <Button variant="outline" className="h-auto min-h-10 max-w-full whitespace-normal" />
            }
          >
            <SlidersHorizontalIcon aria-hidden="true" />
            {labels.filter}
            {isLeavingOut > 0 && (
              <span className="text-primary">{labels.filterCount(isLeavingOut)}</span>
            )}
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent>
          <AllergenFilter
            value={choice}
            onValueChange={setChoice}
            allergens={allergens.filter((one) => used.has(one.id))}
            diets={diets}
            mode="hide"
            count={allergenCount(all, choice)}
            labels={{
              allergens: labels.leaveOut,
              diets: labels.diets,
              clear: labels.clear,
              result: labels.result,
            }}
          />
        </CollapsibleContent>
        {isLeavingOut > 0 && (
          <p className="m-0 text-pretty text-sm">
            {labels.shared} {ring}
          </p>
        )}
      </Collapsible>

      <div className="grid min-w-0 grid-cols-1 gap-x-10 @5xl/section:grid-cols-[10rem_minmax(0,1fr)_19rem]">
        <nav
          aria-label={labels.courses}
          className="sticky top-(--glowyx-inset-top,0px) z-10 min-w-0 self-start border-border border-b bg-background @5xl/section:top-[calc(var(--glowyx-inset-top,0px)+1.5rem)] @5xl/section:border-0"
        >
          <ul
            ref={row}
            onTouchStart={() => {
              isHeld.current = true;
            }}
            onTouchEnd={() => {
              isHeld.current = false;
            }}
            onTouchCancel={() => {
              isHeld.current = false;
            }}
            className="m-0 flex list-none gap-1 overflow-x-auto p-1 [scrollbar-width:none] motion-safe:scroll-smooth @5xl/section:flex-col @5xl/section:p-0"
          >
            {found.map(({ course }) => (
              <li key={course.id} className="shrink-0">
                <a
                  href={`#${course.id}`}
                  aria-current={active === course.id ? "location" : undefined}
                  onClick={(event) => {
                    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                    event.preventDefault();
                    goTo(course.id);
                  }}
                  className="flex min-h-11 items-center rounded-md px-3 text-muted-foreground text-sm no-underline hover:text-foreground focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:-outline-offset-2 aria-[current=location]:bg-muted aria-[current=location]:font-medium aria-[current=location]:text-foreground forced-colors:aria-[current=location]:underline @5xl/section:min-h-9"
                >
                  {course.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="grid min-w-0 grid-cols-1 content-start gap-y-10 pt-6 @5xl/section:pt-0">
          {found.length === 0 && <p className="m-0">{labels.nothing(query.trim())}</p>}
          {found.length > 0 && found.every(({ shown }) => shown.length === 0) && (
            <p className="m-0">
              {labels.nothingFits} {ring}
            </p>
          )}
          {found.map(({ course, shown, left }) => {
            const isNow = isServed(course, madeAt);
            return (
              <section
                key={course.id}
                id={course.id}
                aria-labelledby={`${id}-${course.id}`}
                className="min-w-0 scroll-mt-[calc(max(0px,var(--glowyx-inset-top,0px)-var(--glowyx-kept-top,0px))+4rem)] @5xl/section:scroll-mt-[calc(max(0px,var(--glowyx-inset-top,0px)-var(--glowyx-kept-top,0px))+1.5rem)]"
              >
                <div className="grid gap-1 border-border border-b pb-3">
                  <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4">
                    <Heading
                      id={`${id}-${course.id}`}
                      className="m-0 min-w-0 font-semibold text-xl tracking-tight wrap-anywhere"
                    >
                      {course.name}
                    </Heading>
                    {course.served && (
                      <p
                        className={cn("m-0 text-sm tabular-nums", !isNow && "font-medium")}
                        suppressHydrationWarning
                      >
                        {servedText(course, isNow ? labels.served : labels.notNow)}
                      </p>
                    )}
                  </div>
                  {course.description && (
                    <p className="m-0 text-pretty text-muted-foreground text-sm">
                      {course.description}
                    </p>
                  )}
                </div>
                {shown.length > 0 && (
                  <ul className="m-0 min-w-0 list-none divide-y divide-border p-0">
                    {shown.map((dish) => {
                      let closed: string | undefined;
                      if (dish.soldOut) closed = labels.soldOut;
                      else if (!isNow) closed = servedText(course, labels.notNow);
                      else if (dish.collectOnly && way === "delivery") closed = labels.collectOnly;
                      const count = lines.reduce(
                        (sum, line) => sum + (line.dish === dish.id ? line.quantity : 0),
                        0,
                      );
                      return (
                        <li key={dish.id}>
                          <FoodMenuDish
                            dish={dish}
                            headingLevel={headingLevel + 2}
                            count={count}
                            closed={closed}
                            isLoading={open === dish.id && late.isSlow}
                            onAdd={() => {
                              setMissing(null);
                              if (dish.groups?.length) setOpen(dish.id);
                              else addOne({ dish: dish.id, choices: {}, quantity: 1 });
                            }}
                            allergens={allergens}
                            diets={diets}
                            currency={currency}
                            locale={locale}
                            labels={labels}
                          />
                          {missing === dish.id && <div className="pb-4">{noWindow}</div>}
                        </li>
                      );
                    })}
                  </ul>
                )}
                {left.length > 0 && (
                  <p className="m-0 pt-3 text-pretty text-muted-foreground text-sm">
                    {labels.hidden} {left.join("; ")}
                  </p>
                )}
              </section>
            );
          })}
        </div>
        <aside
          aria-labelledby={`${id}-order`}
          className="sticky top-[calc(var(--glowyx-inset-top,0px)+1.5rem)] hidden max-h-[calc(100dvh-var(--glowyx-inset-top,0px)-3rem)] min-w-0 self-start overflow-y-auto rounded-xl border border-border bg-card p-4 text-card-foreground noscript:hidden @5xl/section:block"
        >
          {cart(
            <Heading id={`${id}-order`} className="m-0 font-semibold text-lg">
              {labels.order}
            </Heading>,
          )}
        </aside>
      </div>
      {/* While it is open it stays, also without a line: the last one can be put back in there. */}
      {(lines.length > 0 || isOrderOpen) && (
        <StickyBar edge="bottom" variant="surface" className="py-3 @5xl/section:hidden">
          {missing === true && <div className="pb-2">{noWindow}</div>}
          <Button
            size="lg"
            className="h-auto min-h-11 w-full whitespace-normal py-2"
            aria-haspopup="dialog"
            aria-expanded={isOrderOpen && late.isReady}
            loading={isOrderOpen && late.isSlow}
            suppressHydrationWarning
            onClick={(event) => {
              // Safari doesn't focus what is pressed, and the drawer gives the focus back to what had it.
              event.currentTarget.focus();
              setMissing(null);
              setOrderOpen(true);
            }}
          >
            <ShoppingBasketIcon aria-hidden="true" />
            {labels.viewOrder(
              sums.count,
              sums.isAbout ? labels.about(money(sums.total)) : money(sums.total),
            )}
          </Button>
        </StickyBar>
      )}
      {late.windows && (
        <>
          <late.windows.FoodMenuOrder
            open={isOrderOpen && late.isReady}
            onOpenChange={setOrderOpen}
            title={labels.order}
            closeLabel={labels.close}
          >
            {cart}
          </late.windows.FoodMenuOrder>
          <late.windows.FoodMenuOptions
            dish={(late.isReady && open && placeOf(courses, { dish: open })?.dish) || null}
            onAdd={addOne}
            onClose={() => setOpen(null)}
            allergens={allergens}
            without={choice.without}
            currency={currency}
            locale={locale}
            labels={labels}
          />
        </>
      )}
      {region}
    </div>
  );
}
