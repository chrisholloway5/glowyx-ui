"use client";

import { cn } from "cn";
import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Toggle,
  ToggleGroup,
  useMediaQuery,
} from "glowyx-ui";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  areaOf,
  type BlockFamily,
  type BlockKind,
  familyTitle,
  isTrade,
  kindTitle,
  type Trade,
  tradeTitle,
} from "../content/families";
import { withBasePath } from "./base-path";
import { cardGrid, TemplateCard } from "./block-card";
import { changeShape } from "./block-morph";
import {
  chosenKind,
  fits,
  type KindCounts,
  nameRow,
  PAGE,
  ROWS,
  recount,
  type TemplateRow,
} from "./block-rows";
import { isScreen, type Screen, screenNames, screens } from "./block-screens";
import { PauseMotion } from "./block-tools";
import { chipClass } from "./chosen";
import { findPieces } from "./find-pieces";
import { focusFilter, type Press } from "./focus-on-navigate";
import { useListQuery } from "./list-query";
import { LoadFailed } from "./load-failed";
import { useMotionPaused, useStill } from "./motion";
import { TextLink } from "./prose";
import { useVisitTheme } from "./theme/apply";

/** From this many templates on, choosing among them helps more than it is in the way. */
const CHOOSE_FROM = 12;

/** A kind or a family. Without an edge until it is chosen: there are too many for a box each. */
const quietChip = cn(chipClass, "group/chip border-transparent px-2.5");

const NAMES = ["kind", "trade", "size"] as const;
const icons = { desktop: Monitor, tablet: Tablet, phone: Smartphone };

let asked: Promise<readonly TemplateRow[]> | undefined;

/** The rows of all templates, fetched once a visit. After a failure they may be asked for again. */
function loadRows(): Promise<readonly TemplateRow[]> {
  asked ??= fetch(withBasePath(`/${ROWS}`)).then((answer) => {
    if (!answer.ok) throw new Error(`${ROWS}: ${answer.status}`);
    return answer.json() as Promise<readonly TemplateRow[]>;
  });
  asked.catch(() => {
    asked = undefined;
  });
  return asked;
}

/** `load` asks for the rows; before that the page has only its first cards. */
function useRows() {
  const [rows, setRows] = useState<readonly TemplateRow[]>();
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    setFailed(false);
    loadRows().then(setRows, () => setFailed(true));
  }, []);
  return { rows, failed, load };
}

/** The templates that fit the words, the best first. */
export function matching(rows: readonly TemplateRow[], q: string): readonly TemplateRow[] {
  if (!q.trim()) return rows;
  const byId = new Map(rows.map((row) => [row.id, row]));
  return findPieces(rows.map(nameRow), q).flatMap(([id]) => byId.get(id) ?? []);
}

const Count = ({ children }: { children: number }) => (
  <span className="text-muted-foreground tabular-nums group-data-pressed/chip:text-inherit">
    {children}
  </span>
);

/** While words or a trade narrow the list: what still has something in it. */
const litChip = "text-foreground";

/** All kinds with their numbers, in a row for each area, and under them the families of the chosen one. */
function Kinds({
  counts,
  lit,
  value,
  onChoose,
}: {
  counts: KindCounts;
  /** Marks those that aren't empty. */
  lit: boolean;
  value: BlockKind | BlockFamily | undefined;
  onChoose: (value: string) => void;
}) {
  const kind = chosenKind(value);
  const areas = [...new Set(counts.map(([id]) => areaOf(id)))];
  return (
    <ToggleGroup
      aria-label="Kind"
      size="sm"
      data-needs-script=""
      value={kind ? [kind] : []}
      onValueChange={([next]) => onChoose(next ?? "")}
      className="hidden w-full grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 gap-y-0.5 lg:grid"
    >
      {areas.map((area) => (
        <div key={area} className="contents">
          <span className="text-muted-foreground text-sm leading-8">{area}</span>
          <div className="flex flex-wrap gap-x-1 gap-y-0.5">
            {counts
              .filter(([id]) => areaOf(id) === area)
              .map(([id, count]) => (
                <Toggle key={id} value={id} className={cn(quietChip, lit && count > 0 && litChip)}>
                  {kindTitle(id)} <Count>{count}</Count>
                </Toggle>
              ))}
          </div>
        </div>
      ))}
    </ToggleGroup>
  );
}

function Families({
  counts,
  value,
  onChoose,
}: {
  counts: KindCounts;
  value: BlockKind | BlockFamily | undefined;
  onChoose: (value: string) => void;
}) {
  const kind = chosenKind(value);
  const [, count = 0, families = []] = counts.find(([id]) => id === kind) ?? [];
  if (!kind || families.length < 2) return null;
  return (
    <ToggleGroup
      aria-label={kindTitle(kind)}
      size="sm"
      value={[value ?? kind]}
      // Pressing the chosen one again goes back to the whole kind.
      onValueChange={([next]) => onChoose(next ?? kind)}
      className="gap-1 border-border max-lg:-mx-(--gutter) max-lg:max-w-none max-lg:flex-nowrap max-lg:overflow-x-auto max-lg:px-(--gutter) max-lg:py-1 lg:border-t lg:pt-3"
    >
      <Toggle value={kind} className={quietChip}>
        All <Count>{count}</Count>
      </Toggle>
      {families.map(([id, each]) => (
        <Toggle key={id} value={id} className={quietChip}>
          {familyTitle(id)} <Count>{each}</Count>
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

/** A choice without a filled field round it: the first entry, whose value is empty, takes it back. */
function Choice({
  label,
  every,
  groups,
  value,
  onChoose,
  className,
}: {
  label: string;
  every: string;
  groups: readonly { title?: string; items: readonly { value: string; label: string }[] }[];
  value: string;
  onChoose: (value: string) => void;
  className?: string;
}) {
  const all = [{ value: "", label: every }, ...groups.flatMap(({ items }) => items)];
  return (
    <Select items={all} value={value} onValueChange={(next) => onChoose(next ?? "")}>
      <SelectTrigger size="sm" aria-label={label} className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="">{every}</SelectItem>
        {groups.map(({ title, items }) => (
          <SelectGroup key={title ?? ""}>
            {title ? <SelectGroupLabel>{title}</SelectGroupLabel> : null}
            {items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}

/** The screen that all cards show. */
function Screens({
  value,
  onChoose,
}: {
  /** None before the window is known. */
  value: Screen | undefined;
  onChoose: (screen: Screen) => void;
}) {
  return (
    <ToggleGroup
      aria-label="Show them on"
      size="sm"
      value={value ? [value] : []}
      // Pressing the chosen screen again sends no value, and changes nothing.
      onValueChange={([next]) => isScreen(next) && onChoose(next)}
      className="gap-1"
    >
      {screenNames.map((name) => {
        const Icon = icons[name];
        return (
          <Toggle key={name} value={name} className={`px-2.5 ${chipClass}`}>
            <Icon aria-hidden="true" />
            {screens[name].title}
          </Toggle>
        );
      })}
    </ToggleGroup>
  );
}

/**
 * Every template on the screen of your choice: a desktop, a tablet or a phone. The server draws the
 * first cards, and in `children` a link to each of the others. Whoever chooses or asks for more gets
 * the rest from a file of its own.
 */
export function BlockGallery({
  first,
  total,
  counts,
  trades,
  children,
}: {
  first: readonly TemplateRow[];
  total: number;
  counts: KindCounts;
  /** Those that some template is made for. */
  trades: readonly Trade[];
  /** Every template as a link. It gives way while something is chosen. */
  children: ReactNode;
}) {
  const [{ q, values, shown }, change] = useListQuery(NAMES);
  const { rows, failed, load } = useRows();
  const wide = useMediaQuery("(min-width: 48rem)");
  const large = useMediaQuery("(min-width: 64rem)");
  const still = useStill();
  // Paused, the cards are pictures again: that stops whatever a template may do.
  const paused = useMotionPaused();
  const theme = useVisitTheme();
  const list = useRef<HTMLUListElement>(null);
  const focusOn = useRef<number>(undefined);

  // The server doesn't know the window, so until then the stylesheet chooses.
  const [here, setHere] = useState(false);
  useEffect(() => setHere(true), []);
  const usual: Screen = wide ? "desktop" : "phone";
  const screen = isScreen(values.size) ? values.size : usual;

  const kind = chosenKind(values.kind) ? (values.kind as BlockKind | BlockFamily) : undefined;
  const trade = values.trade && isTrade(values.trade) ? values.trade : undefined;
  const choosing = Boolean(q.trim() || kind || trade);
  const wanted = Math.max(PAGE, shown);

  useEffect(() => {
    if (choosing || wanted > PAGE) load();
  }, [choosing, wanted, load]);

  const worded = useMemo(() => rows && matching(rows, q), [rows, q]);
  const found = useMemo(
    () => worded?.filter((row) => fits(row, { ...(kind && { kind }), ...(trade && { trade }) })),
    [worded, kind, trade],
  );
  // Each number is what a press on it would show, beside whatever else is chosen.
  const kindCounts = useMemo(
    () =>
      worded
        ? recount(
            counts,
            worded.filter((row) => fits(row, trade ? { trade } : {})),
          )
        : counts,
    [counts, worded, trade],
  );
  const tradeItems = useMemo(() => {
    const ofKind = worded?.filter((row) => fits(row, kind ? { kind } : {}));
    return trades.map((id) => {
      const count = ofKind?.filter((row) => fits(row, { trade: id })).length;
      return { value: id, label: tradeTitle(id) + (count === undefined ? "" : ` (${count})`) };
    });
  }, [worded, kind, trades]);
  const cards = (choosing || wanted > PAGE ? found : undefined)?.slice(0, wanted) ?? first;
  const count = choosing ? found?.length : total;
  const waiting = choosing && !found;

  /** Another choice begins at the start of the list, for somebody who is far down in it too. */
  const choose = (next: { q?: string; values?: Record<string, string> }) => {
    change(next);
    const top = list.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) list.current?.scrollIntoView({ block: "start", behavior: "instant" });
  };
  const chooseKind = (value: string) => choose({ values: { kind: value } });

  const chooseScreen = (next: Screen) => {
    if (next === screen || !list.current) return;
    const size = next === usual ? "" : next;
    changeShape(list.current, () => change({ values: { size }, shown }), still);
  };

  const more = Math.min(PAGE, (count ?? 0) - cards.length);
  const showMore = () => {
    focusOn.current = cards.length;
    change({ shown: cards.length + PAGE });
  };
  // Tab goes on from the first of the new cards.
  useEffect(() => {
    const at = focusOn.current;
    if (at === undefined || cards.length <= at) return;
    focusOn.current = undefined;
    list.current?.children[at]?.querySelector("a")?.focus();
  }, [cards.length]);

  const others = q.trim() && (kind || trade) ? (worded?.length ?? 0) : 0;
  const areas = [...new Set(counts.map(([id]) => areaOf(id)))];
  // Under what chooses the kind: the row of kinds, or in a narrower window the field for it.
  const families = <Families counts={kindCounts} value={kind} onChoose={chooseKind} />;

  return (
    <div className="@container flex flex-col gap-4">
      {total >= CHOOSE_FROM ? (
        <Kinds
          counts={kindCounts}
          lit={Boolean(q.trim() || trade)}
          value={kind}
          onChoose={chooseKind}
        />
      ) : null}
      {large ? families : null}
      <div
        data-needs-script=""
        data-gallery-bar=""
        className="z-10 flex flex-wrap items-center gap-x-3 gap-y-3 bg-background lg:sticky lg:top-(--head) lg:-my-3 lg:py-3"
      >
        {total >= CHOOSE_FROM ? (
          // biome-ignore lint/a11y/noStaticElementInteractions: whoever points at a filter will want the list, so it comes a little earlier
          <div
            onFocus={load}
            onPointerEnter={load}
            className="grid min-w-0 flex-1 basis-[min(18rem,100%)] grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-2 lg:flex"
          >
            <Input
              type="search"
              size="sm"
              autoComplete="off"
              aria-label="Filter templates"
              placeholder="A page or a job, such as booking"
              value={q}
              onValueChange={(next) => choose({ q: next })}
              className="max-lg:col-span-full lg:max-w-72 lg:flex-1"
            />
            <Choice
              label="Kind"
              every="Every kind"
              value={chosenKind(kind) ?? ""}
              onChoose={chooseKind}
              className="lg:hidden"
              groups={areas.map((title) => ({
                title,
                items: kindCounts
                  .filter(([id]) => areaOf(id) === title)
                  .map(([id, each]) => ({ value: id, label: `${kindTitle(id)} (${each})` })),
              }))}
            />
            <Choice
              label="Trade"
              every="Every trade"
              value={trade ?? ""}
              onChoose={(next) => choose({ values: { trade: next } })}
              className="lg:w-56"
              groups={[{ items: tradeItems }]}
            />
          </div>
        ) : null}
        <PauseMotion className="max-md:hidden" />
        <Screens value={here ? screen : undefined} onChoose={chooseScreen} />
      </div>
      {large ? null : families}
      <div className="flex min-h-8 flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground text-sm">
        <p role="status">
          {count === undefined
            ? ""
            : choosing
              ? `${count} of ${total} templates`
              : `${total} ${total === 1 ? "template" : "templates"}`}
        </p>
        {choosing ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={(press) => {
              choose({ q: "", values: { kind: "", trade: "" } });
              focusFilter(press);
            }}
          >
            Show all
          </Button>
        ) : null}
        {theme ? <p>Pictures show the Glowyx theme{wide ? ", live previews yours" : ""}.</p> : null}
      </div>

      {failed ? <LoadFailed what="list" retry={load} /> : null}
      {found && choosing && found.length === 0 ? (
        <NothingFound
          q={q.trim()}
          others={others}
          onOthers={(press) => {
            choose({ values: { kind: "", trade: "" } });
            focusFilter(press);
          }}
        />
      ) : null}
      <ul
        ref={list}
        aria-busy={waiting}
        className={`${cardGrid(here ? screen : "auto")} scroll-mt-40 aria-busy:opacity-50`}
      >
        {cards.map((row) => (
          <TemplateCard
            key={row.id}
            row={row}
            screen={here ? screen : "auto"}
            still={paused}
            // Whoever looks at phones here goes on with a phone there.
            {...(here && screen !== usual && { opensOn: screen })}
          />
        ))}
      </ul>
      {more > 0 && !waiting ? (
        <Button
          variant="outline"
          data-needs-script=""
          onClick={showMore}
          onPointerEnter={load}
          onFocus={load}
          className="mt-4 h-auto min-h-10 max-w-full self-center whitespace-normal py-2"
        >
          Show {more} more of {count}
        </Button>
      ) : null}
      <div hidden={choosing}>{children}</div>
    </div>
  );
}

function NothingFound({
  q,
  others,
  onOthers,
}: {
  q: string;
  /** How many the words alone would find. */
  others: number;
  onOthers: (press: Press) => void;
}) {
  return (
    <div className="flex flex-col items-start gap-3 py-6">
      <p className="max-w-prose">
        {q ? `No template here fits “${q}”.` : "No template is both of these."}{" "}
        {others > 0 ? null : (
          <>
            Try a shorter word, or{" "}
            <TextLink href="https://github.com/chrisholloway5/glowyx-ui/issues/new/choose">
              ask for it on GitHub
            </TextLink>
            .
          </>
        )}
      </p>
      {others > 0 ? (
        <Button variant="outline" size="sm" onClick={onOthers}>
          Show the {others} of other kinds
        </Button>
      ) : null}
    </div>
  );
}
