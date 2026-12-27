"use client";

import { cn } from "cn";
import {
  type AddressSearch,
  Alert,
  AlertActions,
  AlertDescription,
  addressField,
  BreadcrumbsTrail,
  Button,
  buttonVariants,
  ConfirmDialog,
  DescriptionList,
  formatDate,
  InlineMessage,
  Link,
  PageHeader,
  PageHeaderAction,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderMeta,
  PageHeaderNav,
  PageHeaderTitle,
  PageHeaderTop,
  Skeleton,
  Status,
  TabNav,
  TabNavCount,
  TabNavLink,
  useAddressState,
  useCopy,
  useLeaveGuard,
  usePrint,
  writeAddress,
} from "glowyx-ui";
import {
  ArchiveIcon,
  CircleOffIcon,
  LinkIcon,
  PlusIcon,
  PrinterIcon,
  Trash2Icon,
} from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type MouseEvent,
  type ReactElement,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type Facts,
  type Found,
  type Machine,
  currency as ourCurrency,
  factGroups as ourFactGroups,
  labels as ourLabels,
  locale as ourLocale,
  states as ourStates,
  trail as ourTrail,
  type RecordServer,
  type State,
} from "./record-page-data";
import { FactGroup, type Written } from "./record-page-facts";
import { both, heard, inTime, ownWords, useLoaded, useReturn } from "./record-page-load";
import { Missing, missingTitle } from "./record-page-missing";
import { Overview } from "./record-page-overview";
import { Panel, PartState } from "./record-page-panel";
import { sampleFound, sampleId, sampleNote, sampleServer } from "./record-page-sample";

const tabs = ["overview", "services", "papers", "history"] as const;
const fields = { tab: addressField.choice(tabs, "overview") };
const noIds: readonly string[] = [];

export interface RecordPageProps extends ComponentPropsWithoutRef<"section"> {
  /** Which record, as your server knows it. */
  recordId?: string;
  /** Your server. Without it the section shows a sample that changes nothing. */
  server?: RecordServer;
  /** What your server has found. Without it the record is loaded in the browser. */
  first?: Found;
  /** The query of the page's address as your server has it: the page's `searchParams`. */
  address?: AddressSearch;
  /** Stands before the name of the tab in the address, where the page has other tabs. */
  prefix?: string;
  /** Writes the address in place of `window.history`, for a router that keeps a state of its own. */
  navigate?: (search: string, history: "replace" | "push") => void;
  /** The pages above this one, the nearest last. */
  trail?: typeof ourTrail;
  /** Where a service is entered. Null for people who may not. */
  serviceHref?: string | null;
  /** Draws the links with your router's own: `({ href }) => <NextLink href={href} />`. */
  renderLink?: (link: { href: string }) => ReactElement;
  /** The ids of facts that whoever is signed in may not see. Your server has to leave them out as well. */
  withheld?: readonly string[];
  states?: typeof ourStates;
  factGroups?: typeof ourFactGroups;
  currency?: string;
  /** The level of the title. Default 1. */
  headingLevel?: 1 | 2;
  labels?: Partial<typeof ourLabels>;
  locale?: string;
}

/** One record on a page of its own: its state, its facts, what happened to it and what can be done with it. */
export function RecordPage({ recordId = sampleId, ...props }: RecordPageProps) {
  // Another record is another page: nothing of the last one stays.
  return <OneRecord key={recordId} recordId={recordId} {...props} />;
}

function OneRecord({
  recordId,
  server: ownServer,
  first: ownFirst,
  address,
  prefix,
  navigate,
  trail = ourTrail,
  serviceHref = "#enter-service",
  renderLink,
  withheld = noIds,
  states = ourStates,
  factGroups = ourFactGroups,
  currency = ourCurrency,
  headingLevel = 1,
  labels: ownLabels,
  locale = ourLocale,
  className,
  ...props
}: RecordPageProps & { recordId: string }) {
  const labels = useMemo(() => ({ ...ourLabels, ...ownLabels }), [ownLabels]);
  const server = ownServer ?? sampleServer;
  const level = (headingLevel + 1) as 2 | 3;
  const root = useRef<HTMLElement>(null);
  const [{ tab }, setAddress] = useAddressState(fields, { prefix, initial: address, navigate });

  // ---- What is known of it. Each part is loaded by itself, once somebody wants to see it.

  const [first] = useState(() => ownFirst ?? (ownServer ? undefined : sampleFound()));
  const opened = useLoaded((signal) => server.open(recordId, { signal }), { first });
  /** What this page has done to it, until the server says something newer. */
  const [changed, setChanged] = useState<Found>();
  const found = newest(opened.value, changed);
  const record = found && "record" in found ? found.record : undefined;
  const isThere = record !== undefined;
  const wasThere = useRef(false);
  useEffect(() => {
    if (isThere) wasThere.current = true;
  }, [isThere]);

  /** Counts what was done here, which stands in the history by then. */
  const [revision, setRevision] = useState(0);
  // What draws a tab comes with what stands in it: charts and tables are a lot of script, and most visits end
  // before all of them are seen. When it can't be fetched, the part says so like any other.
  const [chart, setChart] = useState<typeof import("./record-page-hours")>();
  const [parts, setParts] = useState<typeof import("./record-page-parts")>();
  const hours = useLoaded(
    (signal) => both(server.hours(recordId, { signal }), import("./record-page-hours"), setChart),
    { isWanted: isThere && tab === "overview" },
  );
  const services = useLoaded(
    (signal) =>
      both(server.services(recordId, { signal }), import("./record-page-parts"), setParts),
    { isWanted: isThere && tab === "services" },
  );
  const papers = useLoaded(
    (signal) => both(server.papers(recordId, { signal }), import("./record-page-parts"), setParts),
    { isWanted: isThere && tab === "papers" },
  );
  const history = useLoaded(
    (signal) =>
      both(
        server.history(recordId, { signal, after: undefined }),
        import("./record-page-parts"),
        setParts,
      ),
    { isWanted: isThere && tab === "history", revision },
  );
  const others = { overview: hours, services, papers, history };
  useReturn(opened.reload);

  // ---- Changing it.

  const [writing, setWriting] = useState<readonly string[]>([]);
  /** What was being written when the record went. */
  const [lost, setLost] = useState<readonly Written[]>([]);
  // The facts stay where they are on every tab, so another tab takes nothing away.
  const tabless = (address: string) => {
    const { origin, pathname, searchParams } = new URL(address, window.location.href);
    searchParams.delete(`${prefix ?? ""}tab`);
    return `${origin}${pathname}?${searchParams}`;
  };
  const guard = useLeaveGuard(writing.length > 0, {
    allow: (to) => tabless(to) === tabless(window.location.href),
  });
  const [notice, setNotice] = useState<string>();
  const [isBusy, setIsBusy] = useState<State>();
  const [isRemoving, setIsRemoving] = useState(false);

  /** One after the other, each with the version that the one before it has made. */
  const line = useRef<Promise<unknown>>(Promise.resolve());
  const latest = useRef<Machine>(undefined);
  function inTurn<T>(run: () => Promise<T>): Promise<T> {
    const own = line.current.catch(() => {}).then(run);
    line.current = own;
    return own;
  }
  const keep = (next: Machine) => {
    if (next.version >= (latest.current?.version ?? 0)) latest.current = next;
    setChanged({ record: next });
    setRevision((last) => last + 1);
  };

  const canChange = record !== undefined && record.state !== "archived";
  async function saveFacts(before: Machine, change: Partial<Facts>): Promise<Facts | null> {
    const { save } = server;
    if (!save) return null;
    const ids = Object.keys(change) as (keyof Facts)[];
    try {
      const answer = heard(
        await inTurn(async () => {
          const last = latest.current;
          const now = last && last.version > before.version ? last : before;
          // The answer to the one before it may have brought what somebody else has written. Your server
          // would take it for seen by its version, and nobody has seen it yet.
          const isNews = ids.some((id) => ![before.facts[id], change[id]].includes(now.facts[id]));
          if (isNews) return { record: now, isSaved: false };
          return inTime(save(recordId, change, now.version));
        }),
        labels.refused,
      );
      keep(answer.record);
      const { facts } = answer.record;
      // It is there already when an earlier try has saved it and only the answer was lost.
      return answer.isSaved || ids.every((id) => facts[id] === change[id]) ? null : facts;
    } catch (error) {
      throw new Error(ownWords(error) ?? labels.notSaved, { cause: error });
    }
  }
  async function move(to: State) {
    if (!server.move || isBusy) return;
    setNotice(undefined);
    setIsBusy(to);
    try {
      const { move: ask } = server;
      keep(heard(await inTurn(() => inTime(ask(recordId, to))), labels.refused));
    } catch (error) {
      setNotice(ownWords(error) ?? labels.notMoved);
    }
    setIsBusy(undefined);
  }

  // ---- What it says about itself.

  const { copy, status: copyStatus } = useCopy({ resetAfter: 4_000 });
  const { print } = usePrint(root, { title: record?.facts.name });
  const list = trail.at(-1);
  const day = (value: string) => formatDate(value, { locale });

  const frame = {
    ...props,
    ref: root,
    className: cn(
      "@container/record flex w-full min-w-0 flex-col gap-4 p-4 text-foreground in-data-[slot=dashboard]:p-0 @2xl:p-6",
      className,
    ),
  };
  const Heading = `h${headingLevel}` as "h1";
  const note = changed && !ownServer && (
    <p className="text-muted-foreground text-sm print:hidden">{sampleNote}</p>
  );

  if (found && "missing" in found) {
    return (
      <section {...frame} aria-label={missingTitle(found.missing, recordId, labels)}>
        <Missing
          found={found}
          recordId={recordId}
          wasThere={wasThere}
          heading={Heading}
          labels={labels}
          write={day}
        >
          {list && (
            <Link
              href={list.href}
              render={renderLink?.({ href: list.href })}
              className={buttonVariants({ variant: "outline" })}
            >
              {labels.toList}
            </Link>
          )}
        </Missing>
        {/* Whoever has deleted it here wants nothing of it. */}
        {lost.length > 0 && found !== changed && (
          <Panel title={labels.unsaved} headingLevel={level}>
            <DescriptionList
              size="sm"
              items={lost.map(({ id, label, text }) => ({
                id,
                term: label,
                value: text || undefined,
              }))}
            />
          </Panel>
        )}
        {note}
      </section>
    );
  }
  if (!record) {
    return (
      <section {...frame} aria-label={labels.record(recordId)} aria-busy={opened.isLoading}>
        <Heading className="font-semibold text-2xl/8 tracking-tight">
          {labels.record(recordId)}
        </Heading>
        {opened.isLoading ? (
          <div role="status" className="flex flex-col gap-6">
            <span className="sr-only">{labels.loading}</span>
            <Skeleton className="h-5 w-2/3 max-w-md" />
            <Skeleton className="h-10 w-full" />
            <div className="grid gap-4 @4xl/record:grid-cols-[minmax(0,1fr)_20rem]">
              <Skeleton className="h-80" />
              <Skeleton className="h-80" />
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <InlineMessage tone="error" role="alert">
              {labels.failed}
            </InlineMessage>
            <Button size="sm" variant="outline" onClick={opened.reload}>
              {labels.retry}
            </Button>
          </div>
        )}
      </section>
    );
  }

  const { facts, state, since, counts } = record;
  const seen = factGroups.flatMap((group) => {
    const left = group.facts.filter(({ id }) => !withheld.includes(id));
    return left.length > 0 ? [{ ...group, facts: left }] : [];
  });
  const part = { labels, headingLevel: level, locale, currency };
  const count = { overview: null, services: counts.services, papers: counts.papers, history: null };
  const plural = new Intl.PluralRules(locale);
  const amount = (of: "services" | "papers") =>
    labels[of](
      new Intl.NumberFormat(locale).format(counts[of]),
      plural.select(counts[of]) === "one",
    );

  return (
    <section {...frame} aria-label={facts.name}>
      <PageHeader condense>
        <PageHeaderTop className="print:hidden">
          <BreadcrumbsTrail
            items={[...trail, { label: recordId }]}
            size="sm"
            aria-label={labels.trail}
            moreLabel={labels.morePages}
            backLabel={labels.backTo}
            {...(renderLink && {
              renderLink: ({ href }: { href?: string | undefined }) =>
                renderLink({ href: href ?? "" }),
            })}
          />
        </PageHeaderTop>
        <PageHeaderTitle render={<Heading />}>{facts.name}</PageHeaderTitle>
        {!withheld.includes("duty") && facts.duty && (
          <PageHeaderDescription>{labels.cools(facts.duty)}</PageHeaderDescription>
        )}
        <PageHeaderMeta>
          <Status tone={states[state].tone}>{states[state].label}</Status>
          <span className="font-mono text-xs/5">{recordId}</span>
          {!withheld.includes("place") && <span>{facts.place}</span>}
        </PageHeaderMeta>
        <PageHeaderActions overflow="menu" moreLabel={labels.more} className="print:hidden">
          {serviceHref !== null && canChange && (
            <PageHeaderAction
              main
              icon={<PlusIcon />}
              href={serviceHref}
              render={renderLink?.({ href: serviceHref })}
            >
              {labels.enterService}
            </PageHeaderAction>
          )}
          <PageHeaderAction
            icon={<LinkIcon />}
            variant="outline"
            onClick={() => void copy(window.location.href)}
          >
            {labels.copyLink}
          </PageHeaderAction>
          <PageHeaderAction icon={<PrinterIcon />} variant="outline" onClick={() => void print()}>
            {labels.print}
          </PageHeaderAction>
          {server.move && state === "running" && (
            <PageHeaderAction
              icon={<CircleOffIcon />}
              variant="outline"
              disabled={isBusy !== undefined}
              onClick={() => void move("out")}
            >
              {labels.takeOut}
            </PageHeaderAction>
          )}
          {server.move && canChange && (
            <PageHeaderAction
              icon={<ArchiveIcon />}
              variant="outline"
              disabled={isBusy !== undefined}
              onClick={() => void move("archived")}
            >
              {labels.archive}
            </PageHeaderAction>
          )}
          {server.remove && (
            <PageHeaderAction
              icon={<Trash2Icon />}
              variant="outline"
              onClick={() => setIsRemoving(true)}
            >
              {labels.remove}
            </PageHeaderAction>
          )}
        </PageHeaderActions>
        <PageHeaderNav className="print:hidden">
          <TabNav label={labels.tabsOf(facts.name)}>
            {tabs.map((id) => (
              <TabNavLink
                key={id}
                href={writeAddress(fields, { tab: id }, address, { prefix }) || "?"}
                current={id === tab}
                onClick={(event: MouseEvent<HTMLAnchorElement>) => {
                  // With one of these keys the browser opens it in a tab of its own.
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  setAddress({ tab: id }, { history: "push" });
                }}
              >
                {labels.tabs[id]}
                <TabNavCount value={count[id]} locale={locale} />
              </TabNavLink>
            ))}
          </TabNav>
        </PageHeaderNav>
      </PageHeader>

      <div role="status" className="-mb-4 text-sm not-empty:mb-0 print:hidden">
        {copyStatus === "copied" && <InlineMessage tone="success">{labels.copied}</InlineMessage>}
        {copyStatus === "failed" && <InlineMessage tone="error">{labels.notCopied}</InlineMessage>}
      </div>
      {note}
      {notice && (
        <Alert variant="error" size="sm">
          <AlertDescription>{notice}</AlertDescription>
          <AlertActions>
            <Button size="sm" variant="ghost" onClick={() => setNotice(undefined)}>
              {labels.dismiss}
            </Button>
          </AlertActions>
        </Alert>
      )}
      {opened.isFailed && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 print:hidden">
          <InlineMessage tone="error" role="alert">
            {labels.failedOver}
          </InlineMessage>
          <Button size="sm" variant="outline" onClick={opened.reload}>
            {labels.retry}
          </Button>
        </div>
      )}
      {state !== "running" && (
        <Alert variant={state === "out" ? "warning" : "info"} size="sm">
          <AlertDescription suppressHydrationWarning>
            {state === "out"
              ? labels.isOut(day(since?.day ?? ""))
              : labels.isArchived(day(since?.day ?? ""))}
            {since?.why && ` ${since.why}`}
          </AlertDescription>
          {server.move && (
            <AlertActions className="print:hidden">
              <Button
                size="sm"
                variant="outline"
                loading={isBusy === "running"}
                onClick={() => void move("running")}
              >
                {state === "out" ? labels.putBack : labels.bringBack}
              </Button>
            </AlertActions>
          )}
        </Alert>
      )}

      <div className="grid min-w-0 grid-cols-1 items-start gap-4 @4xl/record:grid-cols-[minmax(0,1fr)_20rem] @4xl/record:gap-6 print:block print:space-y-4">
        <div className="min-w-0">
          {tab === "overview" && (
            <Overview {...part} record={record}>
              {chart ? (
                <chart.Hours {...part} hours={hours} />
              ) : (
                <Panel title={labels.hours} headingLevel={level}>
                  <div className="min-h-70.5">
                    <PartState part={hours} labels={labels} lines={6} />
                  </div>
                </Panel>
              )}
            </Overview>
          )}
          {tab !== "overview" && !parts && (
            <PartState part={others[tab]} labels={labels} lines={6} />
          )}
          {tab === "services" && parts && (
            <parts.Services {...part} part={services} withheld={withheld} />
          )}
          {tab === "papers" && parts && <parts.Papers {...part} part={papers} />}
          {tab === "history" && parts && (
            <parts.History
              {...part}
              part={history}
              facts={seen.flatMap((group) => group.facts)}
              onMore={(after, signal) => server.history(recordId, { signal, after })}
            />
          )}
        </div>
        <div
          className={cn(
            "min-w-0 grid-cols-1 items-start gap-4 @2xl/record:grid-cols-2 @4xl/record:grid @4xl/record:grid-cols-1",
            // On a phone they stand below the first page only. What somebody writes there stays all the same.
            tab === "overview" ? "grid" : "hidden print:grid",
          )}
        >
          {seen.map((group) => (
            <FactGroup
              key={group.id}
              group={group}
              facts={facts}
              labels={labels}
              headingLevel={level}
              // What is written stays when the record goes into the archive meanwhile.
              onSave={
                server.save && (canChange || writing.includes(group.id))
                  ? (change) => saveFacts(record, change)
                  : undefined
              }
              onWriting={(id, isWriting) =>
                setWriting((last) => [
                  ...last.filter((one) => one !== id),
                  ...(isWriting ? [id] : []),
                ])
              }
              onLost={(left) =>
                setLost((all) => [
                  ...all.filter(({ id }) => !left.some((one) => one.id === id)),
                  ...left,
                ])
              }
              locale={locale}
              currency={currency}
            />
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={isRemoving}
        onOpenChange={setIsRemoving}
        title={labels.removeTitle(facts.name)}
        description={labels.removeText(amount("services"), amount("papers"))}
        action={labels.removeAction}
        cancel={labels.cancel}
        variant="destructive"
        labels={{ failed: labels.notRemoved }}
        onConfirm={async () => {
          try {
            const { remove } = server;
            if (!remove) return;
            heard(await inTurn(() => inTime(remove(recordId))), labels.refused);
          } catch (error) {
            throw new Error(ownWords(error) ?? labels.notRemoved, { cause: error });
          }
          setChanged({ missing: "deleted" });
        }}
      />
      <ConfirmDialog
        open={guard.blocked !== null}
        onOpenChange={(open) => {
          if (!open) guard.stay();
        }}
        title={labels.leave}
        description={labels.leaveText}
        action={labels.leaveAction}
        cancel={labels.stay}
        variant="destructive"
        onConfirm={guard.proceed}
      />
    </section>
  );
}

/** What the server has said last, or what was done here if that is newer. What was deleted stays so. */
function newest(told: Found | undefined, changed: Found | undefined): Found | undefined {
  if (!changed || !told) return changed ?? told;
  if ("missing" in changed) return changed;
  if ("missing" in told) return told;
  return changed.record.version >= told.record.version ? changed : told;
}
