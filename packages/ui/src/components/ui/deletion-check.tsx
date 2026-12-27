"use client";

import { BanIcon, CalendarClockIcon, ChevronRightIcon, type LucideIcon } from "lucide-react";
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
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { missingControl, useDeletionLook } from "../../lib/deletion-check-look.js";
import { attempt, dayText, verdictOf, wayOf, waysOf } from "../../lib/deletion-check-verdict.js";
import { deletionCheckWords } from "../../lib/deletion-check-words.js";
import { runsScript } from "../../lib/script-address.js";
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
  blockers: readonly {
    id: string;
    text: ReactNode;
    href?: string | undefined;
    /** Until when, as a day such as "2031-05-03" or a moment with its zone. */
    until?: string | null | undefined;
  }[];
  /** What hangs on the thing, by kind. */
  links: readonly {
    kind: string;
    label: string;
    count: number;
    examples?: readonly { id: string; title: string; href?: string | undefined }[] | undefined;
    /** What may happen to them. A kind with no way at all stands in the way. */
    ways: readonly DeletionWay[];
  }[];
  /**
   * From when it may be deleted: a day such as "2031-05-03", which begins where the reader is, or a
   * moment with its zone. What can't be read as either holds it.
   */
  allowedFrom?: string | null | undefined;
}

/** What to do with each kind. */
export type DeletionWays = Record<string, { way: DeletionWay; to?: string | undefined }>;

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
  /** The time now, which says whether `allowedFrom` has come. Default: the reader's clock. */
  now?: Date | number | undefined;
  /** Its words, for another language. */
  labels?: Partial<DeletionCheckLabels> | undefined;
}

export type DeletionCheckProps = DeletionCheckOwnProps &
  Omit<AlertDialogContentProps, keyof DeletionCheckOwnProps>;

/** A link where there is somewhere to look. An address that runs a script is no such place. */
const named = (href: string | undefined, content: ReactNode) =>
  href && !runsScript(href) ? (
    <a data-slot="deletion-check-el" href={href} className="underline underline-offset-4">
      {content}
    </a>
  ) : (
    content
  );

type Link = DeletionReport["links"][number];

/** One line of what stands in the way. */
function Reason({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <li data-slot="deletion-check-el" className="flex min-w-0 items-start gap-2">
      <Icon
        data-slot="deletion-check-el"
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-destructive"
      />
      <span data-slot="deletion-check-el" className="wrap-anywhere min-w-0">
        {children}
      </span>
    </li>
  );
}

type BodyProps = Omit<
  DeletionCheckOwnProps,
  "children" | "open" | "defaultOpen" | "onOpenChange"
> & {
  open: boolean;
  /** Told while it deletes, when nothing may close it. */
  onBusy: (busy: boolean) => void;
  cancelButton: RefObject<HTMLElement | null>;
  close: () => void;
};

/** Hands the focus on when another thing takes the place of the first in an open dialog. */
function Opening(props: BodyProps) {
  const { thing, cancelButton } = props;
  const root = useRef<HTMLDivElement>(null);
  const key = `${thing.kind} ${thing.name}`;
  useFocusHandover(root, key, () => cancelButton.current);
  return (
    <div ref={root} data-slot="deletion-check-el" className="contents">
      <Body key={key} {...props} />
    </div>
  );
}

/** One look and what came of it. It is new for each opening and for each thing. */
function Body({
  check,
  thing,
  movePicker,
  onDelete,
  onArchive,
  confirmText,
  locale: givenLocale,
  timeZone: givenZone,
  now: givenNow,
  labels,
  open,
  onBusy,
  cancelButton,
  close,
}: BodyProps) {
  const say = { ...deletionCheckWords, ...labels };
  const [chosen, setChosen] = useState<Record<string, DeletionWay>>({});
  const [targets, setTargets] = useState<Record<string, string | null>>({});
  const [wrong, setWrong] = useState<{ at: number; message: string } | null>(null);
  const [typed, setTyped] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const id = useId();
  // Not the settings' `now`: that is the time on the server, for a page's first paint.
  const { locale, timeZone } = useDateSettings({ locale: givenLocale, timeZone: givenZone });
  const [clock] = useState(() => Date.now());
  const now = Number(givenNow ?? clock);
  const format = new Intl.NumberFormat(locale);
  const judge = (found: DeletionReport) =>
    verdictOf(found, { now, timeZone, canMove: movePicker !== undefined });
  const countOf = ({ count, label }: Link) => say.count(format.format(count), label);
  const { report, failed, again, region } = useDeletionLook(check, open, say, (found) => {
    const { mayDelete, links } = judge(found);
    if (!mayDelete) return say.blocked;
    return links.length > 0 ? [say.links, ...links.map(countOf)].join(", ") : say.clear(thing.kind);
  });
  // "Try again" goes as it is pressed.
  useFocusHandover(form, `${report !== undefined} ${failed}`, () => cancelButton.current);
  const action = useAsyncAction(
    async ({ signal }, what: "delete" | "archive", ways: DeletionWays) => {
      onBusy(true);
      try {
        await attempt(() => (what === "delete" ? onDelete(ways) : onArchive?.()));
      } finally {
        if (!signal.aborted) onBusy(false);
      }
      if (!signal.aborted) close();
    },
  );
  const { cancel } = action;
  // A dialog that was closed meanwhile must neither close nor hold the next one.
  useEffect(
    () => () => {
      cancel();
      onBusy(false);
    },
    [cancel, onBusy],
  );
  const send = (what: "delete" | "archive", ways: DeletionWays) => {
    // It can still be pressed while it fades.
    if (open) action.run(what, ways);
  };

  const { links = [], stuck = [], from, mayDelete } = report ? judge(report) : {};
  const date = (value: string) => dayText(value, { locale, timeZone });

  function refuse(at: number, message: string) {
    setWrong({ at, message });
    missingControl(form.current, at)?.focus();
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!mayDelete) return;
    const answer = waysOf(links, chosen, targets);
    if ("missing" in answer) {
      const { label } = links[answer.at] as Link;
      return refuse(answer.at, answer.missing === "way" ? say.choose(label) : say.target(label));
    }
    if (confirmText && typed.normalize().trim() !== confirmText.normalize().trim()) {
      return refuse(-1, say.mismatch(confirmText));
    }
    send("delete", answer.ways);
  }

  return (
    <form
      ref={form}
      noValidate
      data-slot="deletion-check-el"
      className="wrap-break-word contents"
      onSubmit={submit}
    >
      {region}
      <AlertDialogHeader>
        <AlertDialogTitle className="wrap-anywhere">
          {say.title(thing.name, thing.kind)}
        </AlertDialogTitle>
        <AlertDialogDescription render={<div />}>
          {!report && !failed && (
            <span data-slot="deletion-check-el" className="flex items-center gap-2">
              <Spinner label="" />
              {say.looking}
            </span>
          )}
          {report &&
            (!mayDelete ? say.blocked : links.length > 0 ? say.links : say.clear(thing.kind))}
        </AlertDialogDescription>
      </AlertDialogHeader>
      {failed && (
        <Alert variant="error" size="sm">
          <AlertTitle>{say.lookFailed}</AlertTitle>
          <Button variant="outline" size="sm" onClick={again}>
            {say.retry}
          </Button>
        </Alert>
      )}
      {report && !mayDelete && (
        <ul data-slot="deletion-check-el" className="m-0 flex list-none flex-col gap-2 p-0">
          {report.blockers.map((blocker) => (
            <Reason key={blocker.id} icon={BanIcon}>
              {named(blocker.href, blocker.text)}
              {blocker.until && (
                <span data-slot="deletion-check-el" className="block text-muted-foreground">
                  {say.until(date(blocker.until))}
                </span>
              )}
            </Reason>
          ))}
          {stuck.map((link) => (
            <Reason key={link.kind} icon={BanIcon}>
              {countOf(link)}
            </Reason>
          ))}
          {from && <Reason icon={CalendarClockIcon}>{say.from(date(from))}</Reason>}
        </ul>
      )}
      {mayDelete &&
        links.map((link, index) => {
          const way = wayOf(link, chosen);
          const offered = link.ways;
          const labelId = id + index;
          const examples = link.examples ?? [];
          return (
            <div
              key={link.kind}
              data-slot="deletion-check-el"
              data-at={index}
              className="flex min-w-0 flex-col gap-2 rounded-lg border border-border p-3"
            >
              <span
                data-slot="deletion-check-el"
                id={labelId}
                className="font-medium wrap-anywhere"
              >
                {countOf(link)}
              </span>
              {examples.length > 0 && (
                <Collapsible>
                  <CollapsibleTrigger
                    aria-describedby={labelId}
                    className="group/examples flex min-h-6 items-center gap-1 rounded-sm text-muted-foreground text-sm"
                  >
                    <ChevronRightIcon
                      data-slot="deletion-check-el"
                      aria-hidden="true"
                      className="size-4 group-data-panel-open/examples:rotate-90 rtl:-scale-x-100"
                    />
                    {say.examples}
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <ul
                      data-slot="deletion-check-el"
                      className="m-0 flex list-none flex-col gap-1 ps-5"
                    >
                      {examples.map((example) => (
                        <li
                          data-slot="deletion-check-el"
                          key={example.id}
                          className="wrap-anywhere"
                        >
                          {named(example.href, <bdi>{example.title}</bdi>)}
                        </li>
                      ))}
                      {link.count > examples.length && (
                        <li data-slot="deletion-check-el" className="text-muted-foreground">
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
                    // The picker goes, and what was picked in it.
                    setTargets((last) => ({ ...last, [link.kind]: null }));
                    setWrong(null);
                  }}
                  disabled={action.pending}
                  className="flex flex-col gap-1"
                >
                  {offered.map((option) => (
                    <label
                      data-slot="deletion-check-el"
                      key={option}
                      className="flex min-h-6 items-center gap-2"
                    >
                      <RadioGroupItem value={option} />
                      <span data-slot="deletion-check-el" className="min-w-0">
                        {say.way(option)}
                      </span>
                    </label>
                  ))}
                </RadioGroup>
              ) : (
                <span data-slot="deletion-check-el" className="text-muted-foreground text-sm">
                  {say.way(way as DeletionWay)}
                </span>
              )}
              {way === "move" && movePicker && (
                <div data-slot="deletion-check-el" data-target="" className="min-w-0">
                  {movePicker(link.kind, (to) => {
                    // A picker may tell it at each draw: the same again is no reason for another one.
                    setTargets((last) =>
                      last[link.kind] === to ? last : { ...last, [link.kind]: to },
                    );
                    setWrong(null);
                  })}
                </div>
              )}
              {wrong?.at === index && (
                <p
                  data-slot="deletion-check-el"
                  role="alert"
                  className="m-0 text-destructive text-sm"
                >
                  {wrong.message}
                </p>
              )}
            </div>
          );
        })}
      {mayDelete && confirmText && (
        <div data-at="-1">
          <Field invalid={wrong?.at === -1}>
            <FieldLabel>
              <span data-slot="deletion-check-el" className="wrap-anywhere min-w-0">
                {say.type(confirmText)}
              </span>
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
            {wrong?.at === -1 && (
              <FieldError match role="alert" className="wrap-anywhere">
                {wrong.message}
              </FieldError>
            )}
          </Field>
        </div>
      )}
      {action.error != null && (
        <Alert variant="error" size="sm">
          <AlertDescription>
            {(action.error instanceof Error && action.error.message) || say.failed}
          </AlertDescription>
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
          <Button loading={action.pending} onClick={() => send("archive", {})}>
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
  const onBusy = useStableCallback((next: boolean) => {
    busy.current = next;
  });
  const cancelButton = useRef<HTMLElement>(null);
  // Each opening looks anew, also one that comes while the last is still fading.
  const [opening, setOpening] = useState({ open, count: 0 });
  if (opening.open !== open) setOpening({ open, count: opening.count + (open ? 1 : 0) });

  return (
    <AlertDialog
      open={open}
      actionsRef={actions}
      onOpenChange={(next, details) => {
        if (busy.current) {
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
        {...props}
      >
        <Opening
          key={opening.count}
          {...{ check, thing, movePicker, onDelete, onArchive, confirmText, locale, timeZone, now }}
          {...{ labels, open, cancelButton }}
          onBusy={onBusy}
          close={() => actions.current?.close()}
        />
      </AlertDialogContent>
    </AlertDialog>
  );
});
