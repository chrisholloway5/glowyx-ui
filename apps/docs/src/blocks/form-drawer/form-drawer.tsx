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
} from "glowyx-ui";
import { PlusIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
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
import { QuickForm } from "./form-drawer-form";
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
   * Adds one, and answers with it as your server has it, its id above all. Reject it with an Error to say
   * why that didn't work, or with `{ fields: { amount: "…" } }` to say it at the fields. The form stays.
   */
  // biome-ignore lint/suspicious/noConfusingVoidType: a function that answers nothing is right as well
  onAdd?: (values: ExpenseValues, receipt: File | null) => Promise<Expense | void>;
  /** Takes the last one out again. */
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
  const [added, setAdded] = useState<readonly Expense[]>([]);
  const [removed, setRemoved] = useState<readonly string[]>([]);
  const [project, setProject] = useState<string | null>(null);
  /** The one that was added last, for as long as it can be taken out again. */
  const [last, setLast] = useState<Expense | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [isUndoing, setIsUndoing] = useState(false);
  const [lit, setLit] = useState<string | null>(null);
  const [isOpenHere, setIsOpenHere] = useState(false);
  const [address, setAddress] = useHash();
  const isPushed = useRef(false);
  const count = useRef(0);
  const row = useRef<HTMLTableRowElement>(null);

  const open = hash ? address === hash : isOpenHere;
  const Title = `h${headingLevel}` as "h1";
  const Heading = `h${headingLevel + 1}` as "h2";
  const money = (amount: string) => formatMoney(amount, { currency, locale });

  // What the server hands in counts more than what was added here.
  const known = new Set(expenses.map(({ id }) => id));
  const all = [...added.filter(({ id }) => !known.has(id)), ...expenses]
    .filter(({ id }) => !removed.includes(id))
    .sort((a, b) => b.day.localeCompare(a.day));
  const shown = project === null ? all : all.filter((one) => one.project === project);
  const isHidden = last !== null && project !== null && last.project !== project;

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
    const answer = await (onAdd ?? pretend)(values, receipt);
    count.current += 1;
    const expense: Expense = answer ?? {
      id: `new-${count.current}`,
      what: values.what,
      amount: values.amount ?? "0",
      day: values.day ?? "",
      project: values.project ?? "",
      paidBy: values.paidBy ?? "",
      receipt: receipt?.name,
      note: values.note || undefined,
    };
    setAdded((now) => [expense, ...now]);
    setLast(expense);
    setNote(null);
    setLit(expense.id);
  }

  async function undo() {
    if (!last) return;
    setIsUndoing(true);
    try {
      await (onUndo ?? pretend)(last);
      setRemoved((now) => [...now, last.id]);
      setNote(labels.undone(last.what));
      setLast(null);
    } catch {
      setNote(labels.notUndone);
    }
    setIsUndoing(false);
  }

  const lastLine = (note !== null || last !== null) && (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-muted px-3 py-2 text-sm">
      <p className="wrap-anywhere min-w-0">
        {note ?? (last && labels.added(last.what, money(last.amount)))}
        {isHidden && ` ${labels.hidden}`}
      </p>
      {last && (
        <Button variant="link" size="sm" className="px-0" loading={isUndoing} onClick={undo}>
          {labels.undo}
        </Button>
      )}
      {last && isHidden && !open && (
        <Button
          variant="link"
          size="sm"
          className="px-0"
          onClick={() => {
            setProject(null);
            setLit(last.id);
          }}
        >
          {labels.show}
        </Button>
      )}
    </div>
  );

  const addButton = (
    <Button onClick={() => setOpen(true)}>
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
        {status === "ready" && addButton}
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
          <p className="text-muted-foreground text-sm tabular-nums">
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
                    <span className="@xl/expenses:hidden">
                      , {formatDate(expense.day, { locale })}
                    </span>
                  </span>
                </TableHead>
                <TableCell className="@max-2xl/expenses:hidden">{expense.project}</TableCell>
                <TableCell className="@max-2xl/expenses:hidden">{expense.paidBy}</TableCell>
                <TableCell className="whitespace-nowrap @max-xl/expenses:hidden">
                  {formatDate(expense.day, { locale })}
                </TableCell>
                <TableCell numeric className="whitespace-nowrap">
                  {money(expense.amount)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {!onAdd && added.length > 0 && <p className="text-muted-foreground text-sm">{sampleNote}</p>}

      <QuickForm
        as={as}
        open={open && status === "ready"}
        onOpenChange={setOpen}
        onAdd={add}
        last={open && lastLine}
        {...{ projects, people, receiptFrom, labels, locale, currency }}
      />
    </section>
  );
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
