"use client";

import { cn } from "cn";
import {
  type AddressSearch,
  addressField,
  Button,
  formatMoney,
  Input,
  Kanban,
  KanbanCard,
  KanbanCards,
  KanbanColumn,
  KanbanColumnHeader,
  type KanbanLabels,
  type KanbanMove,
  Link,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  multiplyMoney,
  NativeSelect,
  parseDecimal,
  SearchField,
  safeUrl,
  sumMoney,
  Textarea,
  toWallTime,
  useAddressState,
  useAnnounce,
  useNow,
  useStableCallback,
} from "glowyx-ui";
import { BellOffIcon, ChevronDownIcon, EllipsisIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type FocusEvent,
  type FormEvent,
  forwardRef,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  type Deal,
  type DealActions,
  type DealRates,
  type DealStage,
  boardLabels as ourBoardLabels,
  currency as ourCurrency,
  deals as ourDeals,
  labels as ourLabels,
  locale as ourLocale,
  now as ourNow,
  rates as ourRates,
  stages as ourStages,
  timeZone as ourTimeZone,
  text,
} from "./deals-board-data";
import { sampleActions } from "./deals-board-sample";

const DAY = 86_400_000;
/** After so long without an answer the page says that nobody knows. */
const PATIENCE = 30_000;
/** Holds the deals whose stage isn't among `stages`. */
const OTHER = "(other)";

export interface DealsBoardProps extends Omit<ComponentPropsWithoutRef<"section">, "title"> {
  title?: ReactNode;
  stages?: readonly DealStage[] | undefined;
  deals?: readonly Deal[] | undefined;
  /** Days without contact after which a deal is quiet. Default 14. */
  quietAfter?: number | undefined;
  currency?: string | undefined;
  /** For deals in other currencies. Without a rate they are shown apart. */
  rates?: DealRates | undefined;
  /** Your server. Without it the section shows a sample that sends nothing. */
  actions?: DealActions | undefined;
  /** Stands before the names in the address. Default `""`. */
  prefix?: string | undefined;
  /** The query of the page's address as your server has it: the page's `searchParams`. */
  address?: AddressSearch | undefined;
  /** Writes the address in place of `window.history`, for a router that keeps a state of its own. */
  navigate?: ((search: string, history: "replace" | "push") => void) | undefined;
  /** Draws the links with your router's own: `({ href }) => <NextLink href={href} />`. */
  renderLink?: ((link: { href: string }) => ReactElement) | undefined;
  now?: string | number | Date | undefined;
  timeZone?: string | undefined;
  /** The level of the title. Default 2. */
  headingLevel?: 1 | 2 | 3 | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  boardLabels?: Partial<KanbanLabels> | undefined;
  locale?: string | undefined;
}

/** A change that the app doesn't show yet. */
interface Change {
  /** The stage and the closing that the app said when it was made. */
  from: string;
  /** An earlier one that is sent, and that the app may show first. */
  before?: Change | undefined;
  company: string;
  to: string;
  closing?: "won" | "lost" | undefined;
  /** The amount that was asked for. */
  amount?: number | undefined;
  /** It waits for what its stage asks, is sent, or your server has said yes. */
  phase: "asking" | "sent" | "answered";
  asks?: "day" | "amount" | "reason" | "lost" | undefined;
  /** Where the focus is when it comes back. */
  via: "menu" | "handle";
  seq: number;
}

interface Refusal {
  id: string;
  text: string;
}

const stateOf = (deal: Deal) => `${deal.stage} ${deal.closed ?? ""}`;
/** What the app says once it shows the change. */
const goalOf = ({ to, closing }: Change) => `${to} ${closing ?? ""}`;
/** Whether the app still says what it said before, or shows an earlier change of ours. */
const isOnItsWay = ({ from, before }: Change, state: string): boolean =>
  state === from || (!!before && (state === goalOf(before) || isOnItsWay(before, state)));
/** The chain without the change that was refused. */
const without = (change: Change | undefined, seq: number): Change | undefined =>
  change?.seq === seq
    ? change.before
    : change && { ...change, before: without(change.before, seq) };
const answered = (change: Change | undefined, seq: number): Change | undefined =>
  change?.seq === seq
    ? { ...change, phase: "answered" }
    : change && { ...change, before: answered(change.before, seq) };

/** Sales chances by stage with sums, what is expected and which have gone quiet. */
export const DealsBoard = forwardRef<HTMLElement, DealsBoardProps>(function DealsBoard(
  {
    title = text.title,
    stages = ourStages,
    deals = ourDeals,
    quietAfter = 14,
    currency = ourCurrency,
    rates: ownRates,
    actions,
    prefix,
    address,
    navigate,
    renderLink,
    now: ownNow,
    timeZone = ourTimeZone,
    headingLevel = 2,
    labels: ownLabels,
    boardLabels = ourBoardLabels,
    locale = ourLocale,
    className,
    onFocus,
    onBlur,
    ...props
  },
  ref,
) {
  const labels = { ...ourLabels, ...ownLabels };
  const id = useId();
  const Heading = `h${headingLevel}` as "h2";
  const written = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const dayFormat = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
  const sayDay = (day: string) => {
    const time = new Date(`${day}T00:00:00Z`);
    return Number.isNaN(time.getTime()) ? day : dayFormat.format(time);
  };
  const money = (amount: number | string, of = currency) =>
    formatMoney(amount, { locale, currency: of, trimZeros: true });
  const isSample = deals === ourDeals;
  // Nobody's own deals are converted with the rate of a sample.
  const rates = ownRates ?? (isSample ? ourRates : undefined);
  const now = useNow({
    every: "hour",
    now: ownNow ?? (isSample ? ourNow : undefined),
    paused: isSample,
  });
  // The day where the company is, as "2026-05-04".
  const today = now === null ? "" : toWallTime(now, timeZone).slice(0, 10);

  // ---- What is changed and not yet shown by the app.

  const [changes, setChanges] = useState<Readonly<Record<string, Change>>>({});
  const changesNow = useRef(changes);
  const update = (next: (all: Record<string, Change>) => void) => {
    const all = { ...changesNow.current };
    next(all);
    changesNow.current = all;
    setChanges(all);
  };
  const count = useRef(0);
  const [refusals, setRefusals] = useState<readonly Refusal[]>([]);
  const [notice, setNotice] = useState("");
  const [sampled, setSampled] = useState(false);
  const { announce, region } = useAnnounce();

  /** Sent long ago, and nobody has answered: the companies, by the number of the change. */
  const [unanswered, setUnanswered] = useState<Readonly<Record<number, string>>>({});

  /** Whether the app may still come to show it. If not, the app's word holds. */
  const isPending = (change: Change, deal: Deal | undefined) => {
    if (!deal) return false;
    if (change.phase === "answered" && stateOf(deal) === goalOf(change)) return false;
    return isOnItsWay(change, stateOf(deal));
  };
  const shown = deals.map((deal) => {
    const change = changes[deal.id];
    if (!change || !isPending(change, deal)) return deal;
    const closed = change.phase === "asking" ? undefined : change.closing;
    return { ...deal, stage: change.to, closed, amount: change.amount ?? deal.amount };
  });

  // ---- Filters.

  const [asked, setAsked] = useAddressState(
    { q: addressField.text(""), owner: addressField.text("") },
    { prefix, initial: address, navigate },
  );
  const owners = [...new Set(deals.map((deal) => deal.owner))].sort(
    new Intl.Collator(locale).compare,
  );
  const owner = owners.includes(asked.owner) ? asked.owner : "";
  // "cafe" finds "Café".
  const plain = (words: string) =>
    words.trim().normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase(locale);
  const query = plain(asked.q);
  const open = shown.filter(
    (deal) =>
      !deal.closed &&
      (!owner || deal.owner === owner) &&
      (!query || plain(deal.company).includes(query)),
  );

  // ---- Sums.

  const isKnown = (deal: Deal): deal is Deal & { amount: number } => Number.isFinite(deal.amount);
  /** The amount in the board's currency, or null where no rate is known. */
  const inOurs = (deal: Deal & { amount: number }): string | null => {
    if (!deal.currency || deal.currency === currency) return String(deal.amount);
    const rate = rates?.values[deal.currency];
    return rate === undefined ? null : multiplyMoney(deal.amount, rate, currency);
  };
  const chanceOf = (deal: Deal) =>
    deal.chance ?? stages.find((stage) => stage.id === deal.stage)?.chance ?? 0;
  const sumsOf = (all: readonly Deal[]) => {
    const known: string[] = [];
    const apart = new Map<string, number[]>();
    for (const deal of all.filter(isKnown)) {
      const value = inOurs(deal);
      if (value !== null) known.push(value);
      else {
        const other = deal.currency ?? currency;
        apart.set(other, [...(apart.get(other) ?? []), deal.amount]);
      }
    }
    return {
      sum: money(sumMoney(known, currency)),
      apart: [...apart].map(([other, amounts]) =>
        labels.apart(money(sumMoney(amounts, other), other)),
      ),
      missing: [...apart.values()].flat().length,
      converted: all
        .filter(isKnown)
        .some((deal) => !!deal.currency && deal.currency !== currency && inOurs(deal) !== null),
    };
  };
  const expectedLines = open.filter(isKnown).flatMap((deal) => {
    const value = inOurs(deal);
    return value === null
      ? []
      : [{ deal, value, weighted: multiplyMoney(value, chanceOf(deal), currency) }];
  });
  const expected = money(
    sumMoney(
      expectedLines.map((line) => line.weighted),
      currency,
    ),
  );
  const all = sumsOf(open);

  const [isExplained, setExplained] = useState(false);

  // ---- Moving.

  const stageLabel = (stage: string) => stages.find((one) => one.id === stage)?.label ?? stage;
  const root = useRef<HTMLElement | null>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const cardOf = (dealId: string) =>
    root.current
      ?.querySelector(`[data-card="${CSS.escape(dealId)}"]`)
      ?.closest<HTMLElement>("[data-slot=kanban-item]");
  /** The deal that gets the focus when it has been drawn. */
  const focusNext = useRef<{ id: string; via: Change["via"] } | null>(null);
  /** Whether an entry of a menu was chosen: the focus then doesn't go back to the menu's button. */
  const chose = useRef(false);

  const set = (dealId: string, change: Change | undefined) =>
    update((all) => {
      if (change) all[dealId] = change;
      else delete all[dealId];
    });
  const send = useStableCallback(async (dealId: string, change: Change, answer?: string) => {
    const { seq, company, closing, to } = change;
    const server = actions ?? sampleActions;
    let why = "";
    const patience = setTimeout(() => {
      setUnanswered((all) => ({ ...all, [seq]: company }));
      announce(labels.noAnswer(company));
    }, PATIENCE);
    try {
      const result = closing
        ? await server.close({ id: dealId, as: closing, reason: answer })
        : await server.move({ id: dealId, to, answer });
      if (result && !result.ok) why = result.message ?? labels.failed;
      else if (!actions) setSampled(true);
    } catch {
      why = labels.failed;
    }
    clearTimeout(patience);
    setUnanswered((all) =>
      Object.fromEntries(Object.entries(all).filter(([one]) => one !== String(seq))),
    );
    const latest = changesNow.current[dealId];
    set(dealId, (why ? without : answered)(latest, seq));
    // An older answer takes nothing back that came after it.
    if (!why || latest?.seq !== seq) return;
    const { activeElement } = document;
    // The number of the deals had the focus only because the card was gone.
    if (activeElement === status.current || cardOf(dealId)?.contains(activeElement)) {
      focusNext.current = { id: dealId, via: change.via };
    }
    const message = labels.refused(company, why);
    setRefusals((list) => [
      ...list.filter((one) => one.id !== dealId),
      { id: dealId, text: message },
    ]);
    announce(message);
  });

  const go = (deal: Deal, change: Change, answer?: string) => {
    focusNext.current = { id: deal.id, via: change.via };
    set(deal.id, change);
    if (change.phase === "asking") return;
    announce(
      change.closing
        ? labels.closed(deal.company, change.closing)
        : labels.moved(deal.company, stageLabel(change.to)),
    );
    void send(deal.id, change, answer);
  };
  const begin = (deal: Deal, change: Pick<Change, "to" | "closing" | "asks" | "via">) => {
    const source = deals.find((one) => one.id === deal.id);
    if (!source) return;
    const latest = changesNow.current[deal.id];
    setNotice("");
    setRefusals((list) => list.filter((one) => one.id !== deal.id));
    chose.current = true;
    go(deal, {
      ...change,
      from: stateOf(source),
      before: latest?.phase === "asking" ? latest.before : latest,
      company: deal.company,
      phase: change.asks ? "asking" : "sent",
      seq: ++count.current,
    });
  };

  const moveTo = (dealId: string, to: string, via: Change["via"]) => {
    const deal = shown.find((one) => one.id === dealId);
    const stage = stages.find((one) => one.id === to);
    if (!deal || deal.closed || !stage || deal.stage === to) return;
    const change = changesNow.current[dealId];
    const home = change?.before?.to ?? deals.find((one) => one.id === dealId)?.stage;
    // Taken back from the stage that asks, it is only where it was.
    if (change?.phase === "asking" && home === to) cancel(dealId, via);
    else begin(deal, { to, asks: stage.asks, via });
  };
  const closeAs = (deal: Deal, closing: "won" | "lost") =>
    begin(deal, {
      to: deal.stage,
      closing,
      asks: closing === "lost" ? "lost" : undefined,
      via: "menu",
    });
  const submit = (deal: Deal, answer: string) => {
    const change = changesNow.current[deal.id];
    if (change?.phase !== "asking") return;
    const amount = change.asks === "amount" ? Number(answer) : undefined;
    go(deal, { ...change, phase: "sent", amount }, answer);
  };
  const cancel = (dealId: string, via?: Change["via"]) => {
    const change = changesNow.current[dealId];
    focusNext.current = { id: dealId, via: via ?? change?.via ?? "menu" };
    set(dealId, change?.before);
  };

  // Somebody else changes a deal while its question is open: the question is about something that is gone.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- it ends by itself: what it drops is gone at the next run
  useEffect(() => {
    for (const [dealId, change] of Object.entries(changesNow.current)) {
      const deal = deals.find((one) => one.id === dealId);
      if (isPending(change, deal)) continue;
      set(dealId, undefined);
      if (change.phase !== "asking") continue;
      const why = labels.elsewhere(deal?.company ?? change.company);
      setNotice(why);
      announce(why);
    }
  });

  // ---- The focus.

  /** What has the focus here, and at which deal. */
  const focused = useRef<{ element: Element; id: string; via: Change["via"] } | null>(null);
  useLayoutEffect(() => {
    const wanted = focusNext.current;
    focusNext.current = null;
    const { activeElement, body } = document;
    const isNowhere = !activeElement || activeElement === body;
    const isLost = isNowhere && !!focused.current && !focused.current.element.isConnected;
    // A card that somebody else has moved is drawn anew in its new column.
    const next = wanted ?? (isLost ? focused.current : null);
    if (!next) return;
    const card = cardOf(next.id);
    const target =
      card?.querySelector<HTMLElement>("[data-slot=deals-board-ask] :is(input,textarea)") ??
      card?.querySelector<HTMLElement>(
        next.via === "handle" ? "[data-slot=kanban-handle]" : "[data-deal-menu]",
      );
    (target ?? status.current)?.focus();
  });

  // ---- The board.

  // On a narrow screen the board shows one stage at a time by itself.
  const columns = stages.map((stage) => ({ id: stage.id, label: stage.label }));
  const isStage = (id: string) => stages.some((stage) => stage.id === id);
  if (!open.every((deal) => isStage(deal.stage))) {
    columns.push({ id: OTHER, label: labels.otherStage });
  }
  const ordered = [...open].sort((a, b) =>
    (a.next?.day ?? "9999").localeCompare(b.next?.day ?? "9999"),
  );
  const cards = ordered.map((deal) => ({
    id: deal.id,
    column: isStage(deal.stage) ? deal.stage : OTHER,
    deal,
  }));
  const focusIn = (event: FocusEvent<HTMLElement>) => {
    onFocus?.(event);
    const { target } = event;
    focused.current = {
      element: target,
      id: target.closest<HTMLElement>("[data-slot=kanban-item]")?.dataset.motionKey ?? "",
      via: target.closest("[data-slot=kanban-handle]") ? "handle" : "menu",
    };
  };
  const focusOut = (event: FocusEvent<HTMLElement>) => {
    onBlur?.(event);
    // A press elsewhere lets the focus go. The window that was left doesn't, and what is taken away
    // says nothing here.
    if (document.activeElement !== event.target) focused.current = null;
  };
  const nameView = ({ id: of, company, href }: Deal) => {
    // The address comes with the data: one that runs a script is no link.
    const to = safeUrl(href)?.href;
    const name = <bdi data-deal={of}>{company}</bdi>;
    return to ? (
      <Link href={to} variant="quiet" tone="default" render={renderLink?.({ href: to })}>
        {name}
      </Link>
    ) : (
      name
    );
  };
  const titleId = `${id}title`;

  return (
    <section
      aria-labelledby={titleId}
      {...props}
      ref={(element) => {
        root.current = element;
        if (typeof ref === "function") ref(element);
        else if (ref) ref.current = element;
      }}
      className={cn(
        "@container flex w-full min-w-0 flex-col gap-4 p-4 text-foreground wrap-anywhere @2xl:p-6",
        className,
      )}
      onFocus={focusIn}
      onBlur={focusOut}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Heading id={titleId} className="font-semibold text-xl">
          {title}
        </Heading>
        <Button
          suppressHydrationWarning
          variant="outline"
          className="h-auto min-h-10 whitespace-normal py-1.5"
          aria-expanded={isExplained}
          aria-controls={`${id}expected`}
          onClick={() => setExplained(!isExplained)}
        >
          <span suppressHydrationWarning>
            {labels.expected(expected)}
            {all.missing > 0 && (
              <>
                {" "}
                <span suppressHydrationWarning className="block font-normal text-xs">
                  {labels.without(all.missing, written.format(all.missing))}
                </span>
              </>
            )}
          </span>
          <ChevronDownIcon
            aria-hidden="true"
            className={cn("size-4 shrink-0", isExplained && "rotate-180")}
          />
        </Button>
      </div>
      <div
        id={`${id}expected`}
        hidden={!isExplained}
        className="rounded-lg border border-border bg-card p-4 text-card-foreground text-sm tabular-nums"
      >
        {isExplained && (
          <div className="flex min-w-0 flex-col gap-2">
            <p className="font-medium">{labels.expectedTitle}</p>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(16rem,100%),1fr))] gap-2">
              {expectedLines.map(({ deal, value, weighted }) => (
                <li key={deal.id}>
                  <bdi className="font-medium">{deal.company}</bdi>
                  <span className="block">
                    {labels.line(money(value), percent.format(chanceOf(deal)), money(weighted))}
                  </span>
                </li>
              ))}
            </ul>
            {all.converted && rates && <p>{labels.converted(sayDay(rates.day))}</p>}
            {all.apart.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <SearchField
          className="min-w-0 flex-[1_1_14rem]"
          aria-label={labels.search}
          placeholder={labels.searchHint}
          clearLabel={labels.clearSearch}
          value={asked.q}
          onValueChange={(q) => setAsked({ q })}
        />
        <NativeSelect
          className="w-auto min-w-0 flex-[1_1_9rem] @2xl:flex-none"
          aria-label={labels.owner}
          value={owner}
          onValueChange={(next) => setAsked({ owner: next })}
        >
          <option value="">{labels.everybody}</option>
          {owners.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </NativeSelect>
      </div>
      <p
        suppressHydrationWarning
        ref={status}
        tabIndex={-1}
        className="text-muted-foreground text-sm focus-visible:outline-hidden"
      >
        {open.length === 0 ? labels.none : labels.deals(open.length, written.format(open.length))}
      </p>
      {notice !== "" && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span>{notice}</span>
          <Button size="sm" variant="ghost" onClick={() => setNotice("")}>
            {labels.dismiss}
          </Button>
        </div>
      )}
      {refusals.map((refusal, at) => (
        <div key={refusal.id} className="flex flex-wrap items-center gap-2 text-sm">
          <span id={`${id}refusal-${at}`}>{refusal.text}</span>
          <Button
            size="sm"
            variant="ghost"
            aria-describedby={`${id}refusal-${at}`}
            onClick={() => setRefusals((list) => list.filter((one) => one !== refusal))}
          >
            {labels.dismiss}
          </Button>
        </div>
      ))}
      {Object.entries(unanswered).map(([seq, company]) => (
        <p key={seq} className="text-sm">
          {labels.noAnswer(company)}
        </p>
      ))}
      {sampled && !actions && <p className="text-muted-foreground text-sm">{labels.sampleNote}</p>}
      <Kanban
        label={labels.board}
        columns={columns}
        cards={cards}
        // Money and days are written otherwise by another browser: they stay out of the labels.
        getCardLabel={(card) => card.deal.company}
        headingLevel={(headingLevel + 1) as 3 | 4}
        columnWidth="minmax(14rem, 1fr)"
        sorted
        canMove={(_, to) => to.column !== OTHER}
        // The section tells of a move itself, once it is more than a question.
        labels={{ ...boardLabels, moved: () => "" }}
        onMove={(move: KanbanMove<(typeof cards)[number]>) =>
          moveTo(move.card.id, move.to.column, "handle")
        }
      >
        {(column, inColumn) => {
          const stageDeals = inColumn.map((card) => (card as (typeof cards)[number]).deal);
          const sums = sumsOf(stageDeals);
          // By its place: an id of yours may have a blank in it.
          const sumId = `${id}sum-${columns.findIndex((one) => one.id === column.id)}`;
          return (
            <KanbanColumn value={column.id} aria-describedby={sumId}>
              <KanbanColumnHeader count={null} />
              <p
                suppressHydrationWarning
                id={sumId}
                className="px-3 pb-2 text-muted-foreground text-xs tabular-nums"
              >
                {labels.deals(stageDeals.length, written.format(stageDeals.length))} · {sums.sum}
                {sums.apart.map((line) => (
                  <span suppressHydrationWarning key={line} className="block">
                    {line}
                  </span>
                ))}
              </p>
              <KanbanCards>
                {stageDeals.map((deal) => {
                  const change = changes[deal.id];
                  const quietFor = Math.round(
                    (Date.parse(today) - Date.parse(deal.lastContact)) / DAY,
                  );
                  const isAsking = change?.phase === "asking";
                  return (
                    <KanbanCard key={deal.id} value={deal.id} title={nameView(deal)}>
                      {/* The menu and the question are drawn inside the card, under its title. */}
                      <div data-card={deal.id} className="flex min-w-0 flex-col gap-1.5 text-sm">
                        <p suppressHydrationWarning className="tabular-nums">
                          {isKnown(deal)
                            ? money(deal.amount, deal.currency ?? currency)
                            : labels.noAmount}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          <bdi suppressHydrationWarning>
                            {deal.next
                              ? labels.next(deal.next.what, sayDay(deal.next.day))
                              : labels.noStep}
                          </bdi>{" "}
                          · <bdi>{deal.owner}</bdi>
                        </p>
                        {quietFor > quietAfter && (
                          <p suppressHydrationWarning className="flex items-center gap-1 text-xs">
                            <BellOffIcon aria-hidden="true" className="size-3.5 shrink-0" />
                            {labels.quiet(quietFor, written.format(quietFor))}
                          </p>
                        )}
                        {isAsking ? (
                          <Ask
                            key={change.seq}
                            kind={change.asks ?? "reason"}
                            question={
                              change.asks === "lost"
                                ? undefined
                                : stages.find((stage) => stage.id === change.to)?.question
                            }
                            currency={deal.currency ?? currency}
                            labels={labels}
                            locale={locale}
                            onSubmit={(answer) => submit(deal, answer)}
                            onCancel={() => cancel(deal.id)}
                          />
                        ) : (
                          <Menu
                            onOpenChange={(isOpen) => {
                              if (isOpen) chose.current = false;
                            }}
                          >
                            <MenuTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  data-deal-menu={deal.id}
                                  className="self-start"
                                />
                              }
                              aria-label={labels.actions(deal.company)}
                            >
                              <EllipsisIcon aria-hidden="true" />
                            </MenuTrigger>
                            <MenuContent finalFocus={() => !chose.current}>
                              {stages
                                .filter((stage) => stage.id !== deal.stage)
                                .map((stage) => (
                                  <MenuItem
                                    key={stage.id}
                                    onClick={() => moveTo(deal.id, stage.id, "menu")}
                                  >
                                    {labels.moveTo(stage.label)}
                                  </MenuItem>
                                ))}
                              <MenuItem onClick={() => closeAs(deal, "won")}>{labels.won}</MenuItem>
                              <MenuItem onClick={() => closeAs(deal, "lost")}>
                                {labels.lost}
                              </MenuItem>
                            </MenuContent>
                          </Menu>
                        )}
                      </div>
                    </KanbanCard>
                  );
                })}
              </KanbanCards>
            </KanbanColumn>
          );
        }}
      </Kanban>
      {region}
    </section>
  );
});

/** The one thing that a move asks for, at the card. */
function Ask({
  kind,
  question,
  currency,
  labels,
  locale,
  onSubmit,
  onCancel,
}: {
  kind: "day" | "amount" | "reason" | "lost";
  question: string | undefined;
  currency: string;
  labels: typeof ourLabels;
  locale: string;
  onSubmit: (answer: string) => void;
  onCancel: () => void;
}) {
  const id = useId();
  const [value, setValue] = useState("");
  const [wrong, setWrong] = useState("");
  const send = (event: FormEvent) => {
    event.preventDefault();
    const typed = value.trim();
    // As it is written there: "1.250,50" in German.
    const answer = kind === "amount" ? (parseDecimal(typed, locale) ?? "") : typed;
    if (!typed) setWrong(labels.missing);
    else if (kind === "amount" && !(Number(answer) > 0)) setWrong(labels.wrongAmount);
    else onSubmit(answer);
  };
  // What is typed here is no command for the board.
  const keys = (event: KeyboardEvent) => {
    event.stopPropagation();
    if (event.key === "Escape" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      onCancel();
    }
  };
  const field = {
    id,
    value,
    "aria-invalid": !!wrong || undefined,
    "aria-describedby": wrong ? `${id}error` : undefined,
    onKeyDown: keys,
  };
  const type = (next: string) => {
    setValue(next);
    setWrong("");
  };
  return (
    <form
      data-slot="deals-board-ask"
      noValidate
      className="flex min-w-0 flex-col gap-1.5"
      onSubmit={send}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <label htmlFor={id} className="text-xs">
        {question ?? (kind === "amount" ? labels.asks.amount(currency) : labels.asks[kind])}
      </label>
      {kind === "reason" || kind === "lost" ? (
        <Textarea {...field} rows={2} onValueChange={type} />
      ) : (
        <Input
          {...field}
          type={kind === "day" ? "date" : "text"}
          inputMode={kind === "amount" ? "decimal" : undefined}
          onValueChange={type}
        />
      )}
      {wrong && (
        <p id={`${id}error`} className="text-destructive text-xs">
          {wrong}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm">
          {labels.send}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel} onKeyDown={keys}>
          {labels.cancel}
        </Button>
      </div>
    </form>
  );
}
