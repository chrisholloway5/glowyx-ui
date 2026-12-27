"use client";

import { cn } from "cn";
import {
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateTitle,
  formatDate,
  formatMoney,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  sumMoney,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useHash,
  useSteadyPending,
} from "glowyx-ui";
import { PlusIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { heard, type Refused } from "./form-drawer-answer";
import {
  type Expense,
  type ExpenseValues,
  currency as ourCurrency,
  expenses as ourExpenses,
  labels as ourLabels,
  locale as ourLocale,
  people as ourPeople,
  projects as ourProjects,
  receiptFrom as ourReceiptFrom,
  text,
} from "./form-drawer-data";
import type { QuickForm } from "./form-drawer-form";
import { pretend, sampleNote } from "./form-drawer-sample";

export interface FormDrawerProps
  extends Omit<ComponentPropsWithoutRef<"section">, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  expenses?: readonly Expense[];
  projects?: readonly string[];
  people?: readonly string[];
  /** From this amount on a receipt is needed. `null` asks for none. */
  receiptFrom?: number | null;
  /**
   * Adds one, and answers with it as your server has it, its id above all. Answer with `{ ok: false }` and
   * a `message`, or `errors` by the names of the fields, when that didn't work. A promise that is rejected
   * counts as well, with an Error or with `{ fields }`. The form stays.
   */
  // biome-ignore lint/suspicious/noConfusingVoidType: a function that answers nothing is right as well
  onAdd?: (values: ExpenseValues, receipt: File | null) => Promise<Added | Refused | void>;
  /** Takes the last one out again. Undo is offered where this is given and `onAdd` answered with an id. */
  onUndo?: (expense: Expense) => Promise<unknown>;
  /** Where the form opens: at the end of the page over the list, or in the middle. */
  as?: "drawer" | "dialog";
  /** Gives the open form an address, such as "new" for `/expenses#new`. Back then closes it. */
  hash?: string;
  status?: "ready" | "loading" | "error";
  onRetry?: () => unknown;
  headingLevel?: 1 | 2;
  labels?: Partial<typeof ourLabels>;
  /** The language of the numbers and dates. */
  locale?: string;
  currency?: string;
}

/** What the server made of it. What it leaves out stands there as it was typed. */
export type Added = Pick<Expense, "id"> & Partial<Expense>;

/** One that was added here. `before` is the list as it was then, or `null` where the server gave an id. */
type Own = { expense: Expense; before: string | null };

const idsOf = (expenses: readonly Expense[]) => expenses.map(({ id }) => id).join("\n");

/** A list, and a short form beside it that adds one after the other without leaving it. */
export function FormDrawer({
  title = text.title,
  description = text.description,
  expenses = ourExpenses,
  projects = ourProjects,
  people = ourPeople,
  receiptFrom = ourReceiptFrom,
  onAdd,
  onUndo,
  as = "drawer",
  hash,
  status = "ready",
  onRetry,
  headingLevel = 1,
  labels: ownLabels,
  locale = ourLocale,
  currency = ourCurrency,
  className,
  ...props
}: FormDrawerProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const titleId = useId();
  const [added, setAdded] = useState<readonly Own[]>([]);
  const [removed, setRemoved] = useState<readonly string[]>([]);
  const [project, setProject] = useState<string | null>(null);
  /** The one that was added last, for as long as it can be taken out again. */
  const [last, setLast] = useState<Own | null>(null);
  const [note, setNote] = useState<string | null>(null);
  /** The ids of those that are being taken out. */
  const [undoing, setUndoing] = useState<readonly string[]>([]);
  /** Whether the list was there once. While it is fetched again the form stays as it is. */
  const [wasReady, setWasReady] = useState(status === "ready");
  const [lit, setLit] = useState<string | null>(null);
  const [isOpenHere, setIsOpenHere] = useState(false);
  const [address, setAddress] = useHash();
  const isPushed = useRef(false);
  const count = useRef(0);
  const row = useRef<HTMLTableRowElement>(null);
  const line = useRef<HTMLParagraphElement>(null);
  const latest = useRef(last);

  const isWanted = hash ? address === hash : isOpenHere;
  const late = useLateForm(isWanted, () => {
    setOpen(false);
    setNote(labels.formLost);
  });
  const open = isWanted && late.isReady;
  const Title = `h${headingLevel}` as "h1";
  const Heading = `h${headingLevel + 1}` as "h2";
  const money = (amount: string) => formatMoney(amount, { currency, locale });

  if (status === "ready" && !wasReady) setWasReady(true);
  // What the server hands in counts more than what was added here: once it has it, or has another list than
  // when one without an id was added, it alone says what there is.
  const known = new Set(expenses.map(({ id }) => id));
  const own = added.filter(({ expense, before }) =>
    before === null ? !known.has(expense.id) : before === idsOf(expenses),
  );
  if (own.length < added.length) setAdded(own);
  const all = [...own.map(({ expense }) => expense), ...expenses]
    .filter(({ id }) => !removed.includes(id))
    .sort((a, b) => b.day.localeCompare(a.day));
  const shown = project === null ? all : all.filter((one) => one.project === project);
  const isHidden = last !== null && project !== null && last.expense.project !== project;

  useEffect(() => {
    latest.current = last;
  });

  // The new row is lit for a moment once the form no longer lies over it.
  useEffect(() => {
    if (lit === null || open) return;
    row.current?.scrollIntoView?.({ block: "nearest" });
    const timer = setTimeout(() => setLit(null), 2500);
    return () => clearTimeout(timer);
  }, [lit, open]);

  function setOpen(next: boolean) {
    if (next) setNote(null);
    if (!hash) return setIsOpenHere(next);
    if (next) {
      isPushed.current = true;
      setAddress(hash, { history: "push" });
    } else if (address === hash) {
      // Back where one came from, or no step at all for somebody who came with the address.
      if (isPushed.current) history.back();
      else setAddress(null);
      isPushed.current = false;
    }
  }

  async function add(values: ExpenseValues, receipt: File | null) {
    const result = await heard<Added | undefined>(
      async () => (await (onAdd ?? pretend)(values, receipt)) ?? undefined,
      labels.notAdded,
    );
    if (!result.ok) return result;
    const { answer } = result;
    // An answer without an id, such as `{ ok: true }`, says no more than none at all.
    const isNamed = answer?.id !== undefined;
    count.current += 1;
    const expense: Expense = {
      id: `new-${count.current}`,
      what: values.what,
      amount: values.amount ?? "0",
      day: values.day ?? "",
      project: values.project ?? "",
      paidBy: values.paidBy ?? "",
      receipt: receipt?.name,
      note: values.note || undefined,
      ...(isNamed && answer),
    };
    const one: Own = { expense, before: isNamed || !onAdd ? null : idsOf(expenses) };
    setAdded((now) => [one, ...now]);
    setLast(one);
    setNote(null);
    setLit(expense.id);
    return null;
  }

  /** The button in the line may go with this. Whoever was on it finds the line, others stay where they are. */
  function keepFocus(change: () => void) {
    const active = document.activeElement;
    const isHere = active === document.body || line.current?.parentElement?.contains(active);
    flushSync(change);
    if (isHere && !document.activeElement?.closest("button")) line.current?.focus();
  }

  async function undo(one: Own) {
    const { id, what } = one.expense;
    if (undoing.includes(id)) return;
    setUndoing((now) => [...now, id]);
    const result = await heard(() => (onUndo ?? pretend)(one.expense), labels.notUndone(what));
    const newer = latest.current === one ? null : latest.current;
    keepFocus(() => {
      setUndoing((now) => now.filter((other) => other !== id));
      if (result.ok) {
        setRemoved((now) => [...now, id]);
        setNote(newer ? `${labels.undone(what)} ${addedWords(newer)}` : labels.undone(what));
        setLast(newer);
      } else {
        // Undo beside these words is about this one again.
        setNote(result.note);
        setLast(one);
      }
    });
  }

  const addedWords = ({ expense }: Own) => labels.added(expense.what, money(expense.amount));
  // A server can't take out what it gave no id.
  const canUndo = last?.before === null && (!onAdd || onUndo !== undefined);

  const lastLine = (note !== null || last !== null) && (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-muted px-3 py-2 text-sm">
      <p ref={line} tabIndex={-1} className="wrap-anywhere min-w-0 focus:outline-hidden">
        {note ?? (last && addedWords(last))}
        {isHidden && ` ${labels.hidden}`}
      </p>
      {last && canUndo && (
        <Button
          variant="link"
          size="sm"
          className="px-0"
          loading={undoing.includes(last.expense.id)}
          onClick={() => undo(last)}
        >
          {labels.undo}
        </Button>
      )}
      {last && isHidden && !open && (
        <Button
          variant="link"
          size="sm"
          className="px-0"
          onClick={() =>
            keepFocus(() => {
              setProject(null);
              setLit(last.expense.id);
            })
          }
        >
          {labels.show}
        </Button>
      )}
    </div>
  );

  const addButton = (
    <Button
      aria-haspopup="dialog"
      loading={late.isSlow}
      onPointerEnter={late.fetch}
      onFocus={late.fetch}
      onClick={(event) => {
        // Safari doesn't focus what is pressed, and the form gives the focus back to what had it.
        event.currentTarget.focus();
        setOpen(true);
      }}
    >
      <PlusIcon aria-hidden="true" />
      {labels.add}
    </Button>
  );
  const items = [
    { value: null, label: labels.allProjects },
    ...projects.map((value) => ({ value, label: value })),
  ];

  return (
    <section
      {...props}
      aria-labelledby={titleId}
      className={cn(
        "@container/expenses flex w-full min-w-0 flex-col gap-4 p-4 text-foreground in-data-[slot=dashboard]:p-0 @2xl:p-6",
        className,
      )}
    >
      <header className="flex min-w-0 flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <Title
            id={titleId}
            className="wrap-break-word text-balance font-bold text-2xl leading-tight tracking-tight"
          >
            {title}
          </Title>
          {description && (
            <p className="mt-1 max-w-prose text-pretty text-muted-foreground">{description}</p>
          )}
        </div>
        {wasReady && addButton}
      </header>

      {status === "ready" && all.length > 0 && (
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <Select items={items} value={project} onValueChange={setProject}>
            <SelectTrigger aria-label={labels.project} className="w-48 max-w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {items.map(({ value, label }) => (
                <SelectItem key={label} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p suppressHydrationWarning className="text-muted-foreground text-sm tabular-nums">
            {labels.total(
              money(
                sumMoney(
                  shown.map(({ amount }) => amount),
                  currency,
                ),
              ),
              shown.length,
            )}
          </p>
        </div>
      )}

      {/* While the form is open the same line stands in it, and is said there. */}
      <div role="status" className="-mt-4 not-empty:mt-0">
        {!open && lastLine}
      </div>

      {status === "loading" ? (
        <Shapes label={labels.loading} />
      ) : status === "error" ? (
        <EmptyState className="rounded-xl border border-border">
          <EmptyStateTitle render={<Heading />}>{labels.notLoaded}</EmptyStateTitle>
          {onRetry && (
            <EmptyStateActions>
              <Button variant="outline" onClick={onRetry}>
                {labels.retry}
              </Button>
            </EmptyStateActions>
          )}
        </EmptyState>
      ) : shown.length === 0 ? (
        <EmptyState className="rounded-xl border border-border">
          <EmptyStateTitle render={<Heading />}>
            {project === null ? labels.empty : labels.noMatches(project)}
          </EmptyStateTitle>
          {project === null && <EmptyStateDescription>{labels.emptyText}</EmptyStateDescription>}
          {project !== null && (
            <EmptyStateActions>
              <Button variant="outline" onClick={() => setProject(null)}>
                {labels.showAll}
              </Button>
            </EmptyStateActions>
          )}
        </EmptyState>
      ) : (
        <Table surface="card" aria-labelledby={titleId}>
          <TableHeader>
            <TableRow>
              <TableHead>{labels.what}</TableHead>
              <TableHead className="@max-2xl/expenses:hidden">{labels.project}</TableHead>
              <TableHead className="@max-2xl/expenses:hidden">{labels.paidBy}</TableHead>
              <TableHead className="@max-xl/expenses:hidden">{labels.day}</TableHead>
              <TableHead numeric>{labels.amount}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((expense) => (
              <TableRow
                key={expense.id}
                ref={expense.id === lit ? row : undefined}
                data-lit={expense.id === lit || undefined}
                className="scroll-mt-24 scroll-mb-8 transition-colors duration-1000 data-lit:bg-primary/15 data-lit:duration-0 motion-reduce:transition-none forced-colors:data-lit:outline-2 forced-colors:data-lit:outline-[Highlight]"
              >
                <TableHead scope="row" className="whitespace-normal font-medium text-foreground">
                  <span className="wrap-anywhere line-clamp-2">{expense.what}</span>
                  {/* What the columns say that have no room here. */}
                  <span className="wrap-anywhere block font-normal text-muted-foreground text-sm @2xl/expenses:hidden">
                    {expense.project}, {expense.paidBy}
                    <span suppressHydrationWarning className="@xl/expenses:hidden">
                      , {formatDate(expense.day, { locale })}
                    </span>
                  </span>
                </TableHead>
                <TableCell className="@max-2xl/expenses:hidden">{expense.project}</TableCell>
                <TableCell className="@max-2xl/expenses:hidden">{expense.paidBy}</TableCell>
                <TableCell
                  suppressHydrationWarning
                  className="whitespace-nowrap @max-xl/expenses:hidden"
                >
                  {formatDate(expense.day, { locale })}
                </TableCell>
                <TableCell numeric suppressHydrationWarning className="whitespace-nowrap">
                  {money(expense.amount)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {!onAdd && added.length > 0 && <p className="text-muted-foreground text-sm">{sampleNote}</p>}

      {late.Form && (
        <late.Form
          as={as}
          open={open && wasReady}
          onOpenChange={setOpen}
          onAdd={add}
          last={open && lastLine}
          {...{ projects, people, receiptFrom, labels, locale, currency }}
        />
      )}
    </section>
  );
}

/**
 * The form with its drawer, its calendar and its lists. Who only reads the list does without it, so it is
 * fetched when somebody is about to open it, and `onLost` runs when that doesn't work.
 */
function useLateForm(isWanted: boolean, onLost: () => void) {
  const [Form, setForm] = useState<typeof QuickForm | null>(null);
  const [isReady, setReady] = useState(false);
  const isSlow = useSteadyPending(isWanted && !Form);
  const fetched = useRef<Promise<typeof import("./form-drawer-form")>>(undefined);
  const fetch = useCallback(() => {
    if (!fetched.current) {
      fetched.current = import("./form-drawer-form");
      // As without a network. The next press tries again.
      fetched.current.catch(() => {
        fetched.current = undefined;
      });
    }
    return fetched.current;
  }, []);

  const lost = useRef(onLost);
  useEffect(() => {
    lost.current = onLost;
  });
  useEffect(() => {
    if (!isWanted || Form) return;
    let isGone = false;
    fetch().then(
      (loaded) => {
        if (isGone) return;
        // It is there closed for a moment, so that it slides in the first time as well.
        flushSync(() => setForm(() => loaded.QuickForm));
        setReady(true);
      },
      () => {
        if (!isGone) lost.current();
      },
    );
    return () => {
      isGone = true;
    };
  }, [isWanted, Form, fetch]);
  return { Form, isReady, isSlow, fetch };
}

/** Rows as high as real ones, so that nothing moves when they come. */
function Shapes({ label }: { label: string }) {
  return (
    <div className="flex flex-col gap-4">
      <p role="status" className="sr-only">
        {label}
      </p>
      <Skeleton className="h-10 w-48 max-w-full" />
      <div aria-hidden="true" className="rounded-xl border border-border">
        {[52, 38, 44, 30, 48, 36].map((width) => (
          <div
            key={width}
            className="flex h-15 items-center justify-between gap-6 border-border border-b px-3 last:border-b-0 @2xl/expenses:h-10"
          >
            <Skeleton className="h-4" style={{ width: `${width}%` }} />
            <Skeleton className="h-4 w-14" />
          </div>
        ))}
      </div>
    </div>
  );
}
