"use client";

import { cn } from "cn";
import { BanIcon, ChevronRightIcon } from "lucide-react";
import {
  type FormEvent,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { Alert, AlertDescription, AlertTitle } from "./alert.js";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  type AlertDialogContentProps,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  type AlertDialogProps,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "./alert-dialog.js";
import { Button } from "./button.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Input } from "./input.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";
import { Spinner } from "./spinner.js";

export type DeletionWay = "delete" | "move" | "keep";

export interface DeletionReport {
  /** What stands in the way. With any of them there is no Delete. */
  blockers: readonly { id: string; text: ReactNode; href?: string; until?: string }[];
  /** What hangs on the thing, by kind. */
  links: readonly {
    kind: string;
    label: string;
    count: number;
    examples?: readonly { id: string; title: string; href?: string }[];
    ways: readonly DeletionWay[];
  }[];
  /** The first moment it may be deleted, as an ISO date. */
  allowedFrom?: string | undefined;
}

/** What to do with each kind. */
export type DeletionWays = Record<string, { way: DeletionWay; to?: string }>;

export interface DeletionCheckLabels {
  /** Default "Delete Nordwind GmbH?". */
  title: (name: string, kind: string) => ReactNode;
  /** Default "Looking for what belongs to it". */
  looking: string;
  /** Default "Nothing else hangs on this customer.". */
  clear: (kind: string) => string;
  /** Over what hangs on it. Default "What belongs to it". */
  links: string;
  /** Default "12 invoices". */
  count: (count: string, label: string) => string;
  /** The word for each way. Default "Delete along", "Move to another" and "Keep". */
  way: (way: DeletionWay) => string;
  /** Opens the names. Default "Show examples". */
  examples: string;
  /** Default "and 231 more". */
  more: (count: string) => string;
  /** Over the reasons. Default "It can't be deleted yet". */
  blocked: string;
  /** Default "Until 3 May 2031". */
  until: (date: string) => string;
  /** Default "It may be deleted from 3 May 2031". */
  from: (date: string) => string;
  /** Default "Archive instead". */
  archive: string;
  /** Default "Couldn't look for what belongs to it". */
  lookFailed: string;
  /** Default "Try again". */
  retry: string;
  /** Default "Choose what happens to the invoices". */
  choose: (label: string) => string;
  /** Default "Choose where the invoices go". */
  target: (label: string) => string;
  /** Names the field for `confirmText`. Default "Type Nordwind to confirm". */
  type: (text: string) => string;
  /** Default "This doesn't match Nordwind". */
  mismatch: (text: string) => string;
  /** Default "Delete". */
  delete: string;
  /** Default "Cancel". */
  cancel: string;
  /** Default "That didn't work. Try again.". */
  failed: string;
}

export interface DeletionCheckOwnProps {
  /** Looks for what hangs on the thing. It is called each time the dialog opens. */
  check: (signal: AbortSignal) => Promise<DeletionReport>;
  /** What is to be deleted. */
  thing: { name: string; kind: string };
  /** Whether it is open. */
  open?: boolean | undefined;
  /** Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Called when it opens or closes. */
  onOpenChange?: AlertDialogProps["onOpenChange"] | undefined;
  /** What opens it, such as a Button. */
  children?: ReactElement | undefined;
  /** A control that chooses where a kind goes. Without it "move" isn't offered. */
  movePicker?: ((kind: string, onChoose: (id: string | null) => void) => ReactNode) | undefined;
  /** Deletes it. A promise keeps the dialog; a rejection is shown. */
  onDelete: (ways: DeletionWays) => unknown;
  /** Offered when it can't be deleted. */
  onArchive?: (() => unknown) | undefined;
  /** People have to type this before it is deleted. */
  confirmText?: string | undefined;
  /** The language of dates and numbers. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The time zone of dates. Default: the visitor's. */
  timeZone?: string | undefined;
  /** The time now. Default: the clock. */
  now?: Date | number | undefined;
  /** Its words, for another language. */
  labels?: Partial<DeletionCheckLabels> | undefined;
}

export type DeletionCheckProps = DeletionCheckOwnProps &
  Omit<AlertDialogContentProps, keyof DeletionCheckOwnProps>;

const words = { delete: "Delete along", move: "Move to another", keep: "Keep" };

const defaults: DeletionCheckLabels = {
  title: (name) => <>Delete {name}?</>,
  looking: "Looking for what belongs to it",
  clear: (kind) => `Nothing else hangs on this ${kind}.`,
  links: "What belongs to it",
  count: (count, label) => `${count} ${label}`,
  way: (way) => words[way],
  examples: "Show examples",
  more: (count) => `and ${count} more`,
  blocked: "It can’t be deleted yet",
  until: (date) => `Until ${date}`,
  from: (date) => `It may be deleted from ${date}`,
  archive: "Archive instead",
  lookFailed: "Couldn’t look for what belongs to it",
  retry: "Try again",
  choose: (label) => `Choose what happens to the ${label}`,
  target: (label) => `Choose where the ${label} go`,
  type: (text) => `Type ${text} to confirm`,
  mismatch: (text) => `This doesn’t match ${text}`,
  delete: "Delete",
  cancel: "Cancel",
  failed: "That didn’t work. Try again.",
};

const messageOf = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback;

const same = (text: string) => text.normalize("NFC").trim();

type BodyProps = Omit<
  DeletionCheckOwnProps,
  "children" | "open" | "defaultOpen" | "onOpenChange"
> & {
  open: boolean;
  busy: RefObject<boolean>;
  cancelButton: RefObject<HTMLElement | null>;
  close: () => void;
};

/** One look and what came of it. It is new for each opening. */
function Body({
  check,
  thing,
  movePicker,
  onDelete,
  onArchive,
  confirmText,
  locale,
  timeZone,
  now,
  labels,
  open,
  busy,
  cancelButton,
  close,
}: BodyProps) {
  const say = { ...defaults, ...labels };
  const [look, setLook] = useState<{ report?: DeletionReport; failed?: boolean }>({});
  const [attempt, setAttempt] = useState(0);
  const [chosen, setChosen] = useState<Record<string, DeletionWay>>({});
  const [targets, setTargets] = useState<Record<string, string | null>>({});
  const [wrong, setWrong] = useState<{ kind: string | null; message: string } | null>(null);
  const [typed, setTyped] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const id = useId();
  const { announce, region } = useAnnounce({ delay: 100 });
  const run = useStableCallback(check);

  // biome-ignore lint/correctness/useExhaustiveDependencies: each attempt looks anew
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setLook({});
    announce(say.looking);
    const settle = (next: typeof look) => {
      if (!controller.signal.aborted) setLook(next);
    };
    Promise.resolve()
      .then(() => (controller.signal.aborted ? undefined : run(controller.signal)))
      .then(
        (report) => report && settle({ report }),
        () => settle({ failed: true }),
      );
    return () => controller.abort();
  }, [open, attempt, run]);

  const { report, failed } = look;
  const action = useAsyncAction(async (_, what: "delete" | "archive", ways: DeletionWays) => {
    busy.current = true;
    try {
      await (what === "delete" ? onDelete(ways) : onArchive?.());
    } finally {
      busy.current = false;
    }
    close();
  });

  const format = new Intl.NumberFormat(locale);
  const date = (iso: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone }).format(new Date(iso));
  const later = report?.allowedFrom
    ? Date.parse(report.allowedFrom) > Number(now ?? Date.now())
    : false;
  const blocked = Boolean(report && report.blockers.length > 0);
  const mayDelete = Boolean(report) && !blocked && !later;
  const links = report?.links.filter(({ count }) => count > 0) ?? [];
  const waysOf = (link: DeletionReport["links"][number]) =>
    link.ways.filter((way) => way !== "move" || movePicker);
  const wayOf = (link: DeletionReport["links"][number]) => {
    const offered = waysOf(link);
    return (
      chosen[link.kind] ??
      (offered.length === 1 || offered.includes("keep")
        ? offered.includes("keep")
          ? "keep"
          : offered[0]
        : undefined)
    );
  };

  function refuse(kind: string | null, message: string) {
    setWrong({ kind, message });
    const place = kind === null ? "[data-confirm]" : `[data-kind="${CSS.escape(kind)}"]`;
    const group = form.current?.querySelector<HTMLElement>(place);
    // Where the kind has a picker of its own, that is what is missing.
    const target =
      group?.querySelector<HTMLElement>("[data-target] :is(input,button,select,[tabindex])") ??
      group?.querySelector<HTMLElement>("input:not([type=radio]), [role=radio]");
    target?.focus();
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!mayDelete || action.pending) return;
    const ways: DeletionWays = {};
    for (const link of links) {
      const way = wayOf(link);
      if (!way) return refuse(link.kind, say.choose(link.label));
      const to = targets[link.kind];
      if (way === "move" && !to) return refuse(link.kind, say.target(link.label));
      ways[link.kind] = way === "move" ? { way, to: to as string } : { way };
    }
    if (confirmText && same(typed) !== same(confirmText)) {
      return refuse(null, say.mismatch(confirmText));
    }
    action.run("delete", ways);
  }

  return (
    <form
      ref={form}
      noValidate
      data-slot="deletion-check-form"
      className="contents"
      onSubmit={submit}
    >
      {region}
      <AlertDialogHeader>
        <AlertDialogTitle className="wrap-anywhere">
          {say.title(thing.name, thing.kind)}
        </AlertDialogTitle>
        <AlertDialogDescription render={<div />}>
          {!report && !failed && (
            <span className="flex items-center gap-2">
              <Spinner label="" />
              {say.looking}
            </span>
          )}
          {mayDelete && links.length === 0 && say.clear(thing.kind)}
          {mayDelete && links.length > 0 && say.links}
          {report && !mayDelete && say.blocked}
        </AlertDialogDescription>
      </AlertDialogHeader>
      {failed && (
        <Alert variant="error" size="sm">
          <AlertTitle>{say.lookFailed}</AlertTitle>
          <Button variant="outline" size="sm" onClick={() => setAttempt(attempt + 1)}>
            {say.retry}
          </Button>
        </Alert>
      )}
      {report && !mayDelete && (
        <ul data-slot="deletion-check-blockers" className="m-0 flex list-none flex-col gap-2 p-0">
          {report.blockers.map((blocker) => (
            <li key={blocker.id} className="flex min-w-0 items-start gap-2">
              <BanIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
              <span className="wrap-anywhere min-w-0">
                {blocker.href ? (
                  <a href={blocker.href} className="underline underline-offset-4">
                    {blocker.text}
                  </a>
                ) : (
                  blocker.text
                )}
                {blocker.until && (
                  <span className="block text-muted-foreground">
                    {say.until(date(blocker.until))}
                  </span>
                )}
              </span>
            </li>
          ))}
          {later && report.allowedFrom && (
            <li suppressHydrationWarning>{say.from(date(report.allowedFrom))}</li>
          )}
        </ul>
      )}
      {report &&
        !blocked &&
        !later &&
        links.map((link, index) => {
          const way = wayOf(link);
          const offered = waysOf(link);
          const labelId = `${id}-${index}`;
          const examples = link.examples ?? [];
          return (
            <div
              key={link.kind}
              data-slot="deletion-check-link"
              data-kind={link.kind}
              className="flex min-w-0 flex-col gap-2 rounded-lg border border-border p-3"
            >
              <span id={labelId} className="wrap-anywhere font-medium">
                {say.count(format.format(link.count), link.label)}
              </span>
              {examples.length > 0 && (
                <Collapsible>
                  <CollapsibleTrigger className="group/examples flex min-h-6 items-center gap-1 rounded-sm text-muted-foreground text-sm">
                    <ChevronRightIcon
                      aria-hidden="true"
                      className="size-4 group-data-panel-open/examples:rotate-90 rtl:-scale-x-100"
                    />
                    {say.examples}
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <ul className="m-0 flex list-none flex-col gap-1 ps-5">
                      {examples.map((example) => (
                        <li key={example.id} className="wrap-anywhere">
                          {example.href ? (
                            <a href={example.href} className="underline underline-offset-4">
                              <bdi>{example.title}</bdi>
                            </a>
                          ) : (
                            <bdi>{example.title}</bdi>
                          )}
                        </li>
                      ))}
                      {link.count > examples.length && (
                        <li className="text-muted-foreground">
                          {say.more(format.format(link.count - examples.length))}
                        </li>
                      )}
                    </ul>
                  </CollapsibleContent>
                </Collapsible>
              )}
              {offered.length > 1 ? (
                <RadioGroup
                  aria-labelledby={labelId}
                  value={way ?? null}
                  onValueChange={(next) => {
                    setChosen({ ...chosen, [link.kind]: next as DeletionWay });
                    setWrong(null);
                  }}
                  disabled={action.pending}
                  className="flex flex-col gap-1"
                >
                  {offered.map((option) => (
                    <label key={option} className="flex min-h-6 items-center gap-2">
                      <RadioGroupItem value={option} />
                      <span className="min-w-0">{say.way(option)}</span>
                    </label>
                  ))}
                </RadioGroup>
              ) : (
                way && <span className="text-muted-foreground text-sm">{say.way(way)}</span>
              )}
              {way === "move" && movePicker && (
                <div data-target="" className="min-w-0">
                  {movePicker(link.kind, (to) => {
                    setTargets((last) => ({ ...last, [link.kind]: to }));
                    setWrong(null);
                  })}
                </div>
              )}
              {wrong?.kind === link.kind && (
                <p role="alert" className="m-0 text-destructive text-sm">
                  {wrong.message}
                </p>
              )}
            </div>
          );
        })}
      {mayDelete && confirmText && (
        <div data-confirm="">
          <Field invalid={wrong?.kind === null}>
            <FieldLabel>
              <span className="wrap-anywhere min-w-0">{say.type(confirmText)}</span>
            </FieldLabel>
            <Input
              value={typed}
              autoComplete="off"
              spellCheck={false}
              readOnly={action.pending}
              onValueChange={(next) => {
                setTyped(next);
                setWrong(null);
              }}
            />
            {wrong?.kind === null && (
              <FieldError match role="alert" className="wrap-anywhere">
                {wrong.message}
              </FieldError>
            )}
          </Field>
        </div>
      )}
      {action.error != null && (
        <Alert variant="error" size="sm">
          <AlertDescription>{messageOf(action.error, say.failed)}</AlertDescription>
        </Alert>
      )}
      <AlertDialogFooter>
        <AlertDialogClose
          ref={cancelButton as RefObject<HTMLButtonElement>}
          render={<Button variant="outline" disabled={action.pending} focusableWhenDisabled />}
        >
          {say.cancel}
        </AlertDialogClose>
        {report && !mayDelete && onArchive && (
          <Button loading={action.pending} onClick={() => action.run("archive", {})}>
            {say.archive}
          </Button>
        )}
        {mayDelete && (
          <Button type="submit" variant="destructive" loading={action.pending}>
            {say.delete}
          </Button>
        )}
      </AlertDialogFooter>
    </form>
  );
}

/**
 * Looks before something is deleted: what hangs on it, what stands in the way and from which day it
 * may go. It finds nothing itself: `check` does.
 */
export const DeletionCheck = forwardRef<HTMLDivElement, DeletionCheckProps>(function DeletionCheck(
  {
    check,
    thing,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    children,
    movePicker,
    onDelete,
    onArchive,
    confirmText,
    locale,
    timeZone,
    now,
    labels,
    className,
    ...props
  },
  ref,
) {
  const [open, setOpen] = useControllableState<boolean, never[]>({
    value: openProp,
    defaultValue: defaultOpen,
    name: "open",
  });
  const actions = useRef<{ close: () => void; unmount: () => void } | null>(null);
  const busy = useRef(false);
  const cancelButton = useRef<HTMLElement>(null);
  // Each opening looks anew, also one that comes while the last is still fading.
  const [opening, setOpening] = useState({ open, count: 0 });
  if (opening.open !== open) setOpening({ open, count: opening.count + (open ? 1 : 0) });

  return (
    <AlertDialog
      open={open}
      actionsRef={actions}
      onOpenChange={(next, details) => {
        if (!next && busy.current) {
          details.cancel();
          return;
        }
        onOpenChange?.(next, details);
        if (!details.isCanceled) setOpen(next);
      }}
    >
      {children && <AlertDialogTrigger render={children} />}
      <AlertDialogContent
        ref={ref}
        data-slot="deletion-check"
        initialFocus={cancelButton}
        className={cn("wrap-break-word", className as string)}
        {...props}
      >
        <Body
          key={opening.count}
          {...{ check, thing, movePicker, onDelete, onArchive, confirmText, locale, timeZone, now }}
          {...{ labels, open, busy, cancelButton }}
          close={() => actions.current?.close()}
        />
      </AlertDialogContent>
    </AlertDialog>
  );
});
