"use client";

import { cn } from "cn";
import {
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
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  multiplyMoney,
  NativeSelect,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SearchField,
  sumMoney,
  Textarea,
  useAddressState,
  useAnnounce,
  useNow,
  useStableCallback,
} from "glowyx-ui";
import { BellOffIcon, EllipsisIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type FocusEvent,
  type FormEvent,
  forwardRef,
  type KeyboardEvent,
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
  to: string;
  closed?: "won" | "lost" | undefined;
  /** Whether it still waits for what its stage asks, or is sent. */
  phase: "asking" | "sent";
  /** Which kind of answer is asked for. */
  asks?: "day" | "amount" | "reason" | undefined;
  seq: number;
}

interface Refusal {
  id: string;
  text: string;
}

const stateOf = (deal: Deal) => `${deal.stage} ${deal.closed ?? ""}`;

/** Sales chances by stage with sums, what is expected and which have gone quiet. */
export const DealsBoard = forwardRef<HTMLElement, DealsBoardProps>(function DealsBoard(
  {
    title = text.title,
    stages = ourStages,
    deals = ourDeals,
    quietAfter = 14,
    currency = ourCurrency,
    rates = ourRates,
    actions,
    prefix,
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
  const now = useNow({
    every: "hour",
    now: ownNow ?? (isSample ? ourNow : undefined),
    paused: isSample,
  });
  // The day where the company is, as "2026-05-04".
  const today =
    now === null
      ? ""
      : new Intl.DateTimeFormat("en-CA-u-nu-latn", { timeZone, dateStyle: "short" }).format(now);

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

  // A change holds while the app says what it said when it was made.
  const shown = deals.map((deal) => {
    const change = changes[deal.id];
    if (!change || change.from !== stateOf(deal)) return deal;
    return { ...deal, stage: change.to, closed: change.closed ?? deal.closed };
  });

  // ---- Filters.

  const [asked, setAsked] = useAddressState(
    { q: addressField.text(""), owner: addressField.text("") },
    { prefix },
  );
  const owners = [...new Set(deals.map((deal) => deal.owner))].sort(
    new Intl.Collator(locale).compare,
  );
  const owner = owners.includes(asked.owner) ? asked.owner : "";
  const query = asked.q.trim().toLocaleLowerCase(locale);
  const open = shown.filter(
    (deal) =>
      !deal.closed &&
      (!owner || deal.owner === owner) &&
      (!query || deal.company.toLocaleLowerCase(locale).includes(query)),
  );

  // ---- Sums.

  /** The amount in the board's currency, or null where no rate is known. */
  const inOurs = (deal: Deal): string | null => {
    if (!deal.currency || deal.currency === currency) return String(deal.amount);
    const rate = rates?.values[deal.currency];
    return rate === undefined ? null : multiplyMoney(deal.amount, rate, currency);
  };
  const chanceOf = (deal: Deal) =>
    deal.chance ?? stages.find((stage) => stage.id === deal.stage)?.chance ?? 0;
  const sumsOf = (all: readonly Deal[]) => {
    const known: string[] = [];
    const apart = new Map<string, number[]>();
    for (const deal of all) {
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
      converted: all.some(
        (deal) => !!deal.currency && deal.currency !== currency && inOurs(deal) !== null,
      ),
    };
  };
  const expectedLines = open.flatMap((deal) => {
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

  // ---- Moving.

  const stageLabel = (stage: string) => stages.find((one) => one.id === stage)?.label ?? stage;
  const companyOf = (dealId: string) => deals.find((deal) => deal.id === dealId)?.company ?? dealId;
  /** The deal whose menu gets the focus when it has been drawn. */
  const focusNext = useRef<string | null>(null);
  /** Whether an entry of a menu was chosen: the focus then doesn't go back to the menu's button. */
  const chose = useRef(false);

  const send = useStableCallback(async (dealId: string, seq: number, answer?: string) => {
    const change = changesNow.current[dealId];
    if (!change) return;
    const server = actions ?? sampleActions;
    let why = "";
    try {
      const result = change.closed
        ? await server.close({ id: dealId, as: change.closed, reason: answer })
        : await server.move({ id: dealId, to: change.to, answer });
      if (result && !result.ok) why = result.message ?? labels.failed;
      else if (!actions) setSampled(true);
    } catch {
      why = labels.failed;
    }
    // An older answer takes nothing back that came after it.
    if (!why || changesNow.current[dealId]?.seq !== seq) return;
    update((now) => delete now[dealId]);
    const message = labels.refused(companyOf(dealId), why);
    setRefusals((list) => [
      ...list.filter((one) => one.id !== dealId),
      { id: dealId, text: message },
    ]);
    announce(message);
  });

  const begin = (deal: Deal, change: Omit<Change, "from" | "seq">, answer?: string) => {
    const source = deals.find((one) => one.id === deal.id);
    if (!source) return;
    const seq = ++count.current;
    update((all) => {
      all[deal.id] = { ...change, from: stateOf(source), seq };
    });
    setNotice("");
    setRefusals((list) => list.filter((one) => one.id !== deal.id));
    focusNext.current = deal.id;
    chose.current = true;
    if (change.phase === "asking") return;
    announce(
      change.closed
        ? labels.closed(deal.company, change.closed)
        : labels.moved(deal.company, stageLabel(change.to)),
    );
    void send(deal.id, seq, answer);
  };

  const moveTo = (dealId: string, to: string) => {
    const deal = shown.find((one) => one.id === dealId);
    const stage = stages.find((one) => one.id === to);
    if (!deal || !stage || deal.stage === to) return;
    begin(deal, { to, asks: stage.asks, phase: stage.asks ? "asking" : "sent" });
  };
  const closeAs = (deal: Deal, as: "won" | "lost") =>
    begin(deal, {
      to: deal.stage,
      closed: as === "won" ? "won" : undefined,
      ...(as === "lost" ? { asks: "reason" as const, phase: "asking" } : { phase: "sent" }),
    });

  /** Closing as lost is kept apart from a stage that asks for a reason. */
  const [losing, setLosing] = useState<ReadonlySet<string>>(new Set());

  const submit = (deal: Deal, answer: string) => {
    const change = changesNow.current[deal.id];
    if (change?.phase !== "asking") return;
    const isLost = losing.has(deal.id);
    setLosing((all) => new Set([...all].filter((one) => one !== deal.id)));
    update((now) => {
      now[deal.id] = { ...change, phase: "sent", closed: isLost ? "lost" : undefined };
    });
    focusNext.current = deal.id;
    announce(
      isLost
        ? labels.closed(deal.company, "lost")
        : labels.moved(deal.company, stageLabel(change.to)),
    );
    void send(deal.id, change.seq, answer);
  };
  const cancel = (dealId: string) => {
    update((now) => delete now[dealId]);
    setLosing((all) => new Set([...all].filter((one) => one !== dealId)));
    focusNext.current = dealId;
  };

  // Somebody else changes a deal while its question is open: the question is about something that is gone.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- it ends by itself: what it drops is gone at the next run
  useEffect(() => {
    for (const [dealId, change] of Object.entries(changesNow.current)) {
      const deal = deals.find((one) => one.id === dealId);
      if (deal && change.from === stateOf(deal)) continue;
      update((now) => delete now[dealId]);
      if (change.phase !== "asking") continue;
      setLosing((all) => new Set([...all].filter((one) => one !== dealId)));
      const why = labels.elsewhere(deal?.company ?? dealId);
      setNotice(why);
      announce(why);
      focusNext.current = dealId;
    }
  });

  // ---- The focus.

  const root = useRef<HTMLElement | null>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const inside = useRef(false);
  useLayoutEffect(() => {
    const wanted = focusNext.current;
    const { activeElement, body } = document;
    const isLost = !activeElement || activeElement === body;
    if (!wanted) {
      if (inside.current && isLost) status.current?.focus();
      return;
    }
    if (!isLost && !root.current?.contains(activeElement)) {
      focusNext.current = null;
      return;
    }
    focusNext.current = null;
    const card = root.current?.querySelector<HTMLElement>(`[data-card="${CSS.escape(wanted)}"]`);
    const field = card?.querySelector<HTMLElement>(
      "[data-slot=deals-board-ask] :is(input,textarea)",
    );
    (field ?? card?.querySelector<HTMLElement>("[data-deal-menu]") ?? status.current)?.focus();
  });

  // ---- The board.

  // On a narrow screen the board shows one stage at a time by itself.
  const columns = stages.map((stage) => ({ id: stage.id, label: stage.label }));
  const ordered = [...open].sort((a, b) =>
    (a.next?.day ?? "9999").localeCompare(b.next?.day ?? "9999"),
  );
  const cards = ordered.map((deal) => ({ id: deal.id, column: deal.stage, deal }));
  const focusIn = (event: FocusEvent<HTMLElement>) => {
    onFocus?.(event);
    inside.current = true;
  };
  const focusOut = (event: FocusEvent<HTMLElement>) => {
    onBlur?.(event);
    const next = event.relatedTarget as Element | null;
    if (next) inside.current = !!root.current?.contains(next);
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
        <Popover>
          <PopoverTrigger
            suppressHydrationWarning
            render={<Button variant="outline" className="h-auto whitespace-normal" />}
          >
            {labels.expected(expected)}
          </PopoverTrigger>
          <PopoverContent aria-label={labels.expectedTitle}>
            <div className="flex min-w-0 flex-col gap-2 text-sm tabular-nums wrap-anywhere">
              <p className="font-medium">{labels.expectedTitle}</p>
              <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto">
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
          </PopoverContent>
        </Popover>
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
      {refusals.map((refusal) => (
        <div key={refusal.id} role="alert" className="flex flex-wrap items-center gap-2 text-sm">
          <span>{refusal.text}</span>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setRefusals((list) => list.filter((one) => one !== refusal))}
          >
            {labels.dismiss}
          </Button>
        </div>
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
        labels={boardLabels}
        onMove={(move: KanbanMove<(typeof cards)[number]>) => moveTo(move.card.id, move.to.column)}
      >
        {(column, inColumn) => {
          const stageDeals = inColumn.map((card) => (card as (typeof cards)[number]).deal);
          const sums = sumsOf(stageDeals);
          const sumId = `${id}sum-${column.id}`;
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
                    <KanbanCard
                      key={deal.id}
                      value={deal.id}
                      title={<bdi data-deal={deal.id}>{deal.company}</bdi>}
                    >
                      {/* The menu and the question are drawn inside the card, under its title. */}
                      <div data-card={deal.id} className="flex min-w-0 flex-col gap-1.5 text-sm">
                        <p suppressHydrationWarning className="tabular-nums">
                          {money(deal.amount, deal.currency ?? currency)}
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
                            kind={losing.has(deal.id) ? "reason" : (change.asks ?? "reason")}
                            labels={labels}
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
                                    onClick={() => moveTo(deal.id, stage.id)}
                                  >
                                    {labels.moveTo(stage.label)}
                                  </MenuItem>
                                ))}
                              <MenuItem onClick={() => closeAs(deal, "won")}>{labels.won}</MenuItem>
                              <MenuItem
                                onClick={() => {
                                  setLosing((all) => new Set([...all, deal.id]));
                                  closeAs(deal, "lost");
                                }}
                              >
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
  labels,
  onSubmit,
  onCancel,
}: {
  kind: "day" | "amount" | "reason";
  labels: typeof ourLabels;
  onSubmit: (answer: string) => void;
  onCancel: () => void;
}) {
  const id = useId();
  const [value, setValue] = useState("");
  const [isMissing, setMissing] = useState(false);
  const send = (event: FormEvent) => {
    event.preventDefault();
    const answer = value.trim();
    const isWrong = kind === "amount" ? !(Number(answer) > 0) : answer === "";
    if (isWrong) setMissing(true);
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
    "aria-invalid": isMissing || undefined,
    "aria-describedby": isMissing ? `${id}error` : undefined,
    onKeyDown: keys,
  };
  const type = (next: string) => {
    setValue(next);
    setMissing(false);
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
        {labels.asks[kind]}
      </label>
      {kind === "reason" ? (
        <Textarea {...field} rows={2} onValueChange={type} />
      ) : (
        <Input
          {...field}
          type={kind === "day" ? "date" : "text"}
          inputMode={kind === "amount" ? "decimal" : undefined}
          onValueChange={type}
        />
      )}
      {isMissing && (
        <p id={`${id}error`} className="text-destructive text-xs">
          {labels.missing}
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
