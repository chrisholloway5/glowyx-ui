"use client";

import { cn } from "cn";
import { BellOffIcon } from "lucide-react";
import {
  type FocusEvent,
  type FormEvent,
  type ForwardedRef,
  forwardRef,
  type MutableRefObject,
  type ReactElement,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useMutePreview } from "../../lib/mute-window-preview.js";
import {
  fieldTime,
  firstLength,
  type MuteFault,
  type MuteValue,
  muteFault,
  muteFrom,
} from "../../lib/mute-window-value.js";
import { muteStripWords, muteWindowWords } from "../../lib/mute-window-words.js";
import { timeWithDay } from "../../lib/time-with-day.js";
import { Button } from "./button.js";
import { ChoiceChip, ChoiceChips } from "./choice-chips.js";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  type DialogProps,
  DialogTitle,
  DialogTrigger,
} from "./dialog.js";
import { DialogBody } from "./dialog-layout.js";
import { Input } from "./input.js";
import { Switch } from "./switch.js";
import { Textarea } from "./textarea.js";

export interface MutePreview {
  total: number;
  critical: number;
  examples: readonly string[];
}

export interface MuteWindowLabels {
  /** Default "Mute alarms". */
  title: string;
  /** Default "For how long". */
  length: string;
  /** A length. Default "30 min", "1 h" and "1 day". */
  lengthName: (minutes: number) => string;
  /** Default "From (empty for now)". */
  from: string;
  /** Default "Why". */
  reason: string;
  /** Default "Critical ones still ring". */
  exceptCritical: string;
  /** Default "Yesterday it would have kept quiet 14 alarms, 1 of them critical". */
  preview: (total: string, critical: string) => string;
  /** Default "Mute". */
  mute: string;
  /** Default "Cancel". */
  cancel: string;
  /** Default "Say why". */
  noReason: string;
  /** Default "At most 72 hours". */
  tooLong: (hours: string) => string;
  /** Default "Choose a time that is still to come". */
  past: string;
  /** Default "That didn't work. Try again.". */
  failed: string;
}

export interface MuteWindowDialogOwnProps {
  open?: boolean | undefined;
  /** Default `false`. */
  defaultOpen?: boolean | undefined;
  onOpenChange?: DialogProps["onOpenChange"] | undefined;
  /** What opens it, such as a Button. */
  children?: ReactElement | undefined;
  /** What is silenced: your own picker, or the rules in words. */
  scope: ReactNode;
  /** The lengths to choose from, in minutes. Default `[30, 60, 240, 1440]`. */
  lengths?: readonly number[] | undefined;
  /** What the dialog begins with. */
  value?: MuteValue | undefined;
  /** The same. Default an hour from now, critical ones ringing. */
  defaultValue?: MuteValue | undefined;
  /** What it would have kept quiet yesterday. */
  preview?: ((value: MuteValue, signal: AbortSignal) => Promise<MutePreview>) | undefined;
  /** The longest a window may be. Default `72`. */
  maxHours?: number | undefined;
  /** Silences. A promise keeps the dialog; a rejection is shown. */
  onMute: (value: MuteValue) => unknown;
  /** The language of numbers. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The zone in which "From" is meant. Default: the visitor's. */
  timeZone?: string | undefined;
  /** Its words, for another language. */
  labels?: Partial<MuteWindowLabels> | undefined;
}

export type MuteWindowDialogProps = MuteWindowDialogOwnProps &
  Omit<PartProps<"div">, keyof MuteWindowDialogOwnProps>;

type FormProps = Omit<
  MuteWindowDialogOwnProps,
  "open" | "defaultOpen" | "onOpenChange" | "children"
> & {
  open: boolean;
  /** The send that is on its way, which keeps the dialog open. */
  busyRef: MutableRefObject<object | null>;
  close: () => void;
};

function Form({
  scope,
  lengths = [30, 60, 240, 1440],
  value,
  defaultValue,
  preview,
  maxHours = 72,
  onMute,
  locale: givenLocale,
  timeZone,
  labels,
  open,
  busyRef,
  close,
}: FormProps) {
  const say = { ...muteWindowWords, ...labels };
  const { locale, timeZone: zone } = useDateSettings({ locale: givenLocale, timeZone });
  const count = new Intl.NumberFormat(locale);
  const id = useId();
  const start = value ?? defaultValue;
  const [minutes, setMinutes] = useState(() => firstLength(start, lengths, Date.now()));
  const [from, setFrom] = useState(() => fieldTime(start?.from, zone));
  const [reason, setReason] = useState(start?.reason ?? "");
  const [except, setExcept] = useState(start?.exceptCritical ?? true);
  const [wrong, setWrong] = useState<MuteFault | null>(null);
  const asksWhy = wrong === "noReason";
  const reasonField = useRef<HTMLTextAreaElement>(null);
  const { announce, region } = useAnnounce({ delay: 100 });

  const asked = () => muteFrom({ from, minutes, reason, exceptCritical: except }, Date.now(), zone);
  const seen = useMutePreview(
    preview && ((signal) => preview(asked(), signal)),
    `${minutes} ${from} ${except}`,
    ({ total, critical }) => announce(say.preview(count.format(total), count.format(critical))),
  );

  // Each opening has a send of its own: a late answer neither closes nor frees the next one.
  // biome-ignore lint/correctness/useExhaustiveDependencies: each opening begins anew
  useEffect(
    () => () => {
      busyRef.current = null;
    },
    [open, busyRef],
  );
  const action = useAsyncAction(
    async (_, next: MuteValue) => {
      const own = {};
      busyRef.current = own;
      let isOwn: boolean;
      try {
        await onMute(next);
      } finally {
        isOwn = busyRef.current === own;
        if (isOwn) busyRef.current = null;
      }
      if (isOwn) close();
    },
    { failedMessage: say.failed },
  );

  function submit(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    const next = asked();
    const fault = muteFault(next, maxHours, Date.now());
    setWrong(fault);
    if (fault === "noReason") reasonField.current?.focus();
    if (!fault) action.run(next);
  }

  const options = lengths.includes(minutes) ? lengths : [...lengths, minutes];
  return (
    <form noValidate data-slot="mute-window-form" className="contents" onSubmit={submit}>
      {region}
      <DialogBody className="flex flex-col gap-4">
        <div data-slot="mute-window-scope" className="wrap-anywhere min-w-0">
          {scope}
        </div>
        <div data-slot="mute-window-field" className="flex min-w-0 flex-col gap-1">
          <span data-slot="mute-window-label" id={`${id}-length`} className="font-medium">
            {say.length}
          </span>
          <ChoiceChips
            aria-labelledby={`${id}-length`}
            value={String(minutes)}
            onValueChange={(next) => next && setMinutes(Number(next))}
          >
            {options.map((length) => (
              <ChoiceChip key={length} value={String(length)}>
                {say.lengthName(length)}
              </ChoiceChip>
            ))}
          </ChoiceChips>
        </div>
        <label data-slot="mute-window-field" className="flex min-w-0 flex-col gap-1 font-medium">
          {say.from}
          <Input type="datetime-local" value={from} onValueChange={setFrom} />
        </label>
        <label data-slot="mute-window-field" className="flex min-w-0 flex-col gap-1 font-medium">
          {say.reason}
          <Textarea
            ref={reasonField}
            aria-invalid={asksWhy || undefined}
            aria-describedby={asksWhy ? `${id}-wrong` : undefined}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              if (asksWhy) setWrong(null);
            }}
          />
        </label>
        <label data-slot="mute-window-switch" className="flex min-h-6 min-w-0 items-center gap-2">
          <Switch checked={except} onCheckedChange={setExcept} />
          {say.exceptCritical}
        </label>
        {seen && (
          <div
            data-slot="mute-window-preview"
            aria-busy={seen.isOld || undefined}
            className="wrap-anywhere rounded-lg bg-muted p-3 aria-busy:text-muted-foreground"
          >
            {say.preview(count.format(seen.total), count.format(seen.critical))}
            <ul
              data-slot="mute-window-examples"
              className="m-0 list-none p-0 text-muted-foreground"
            >
              {seen.examples.map((example) => (
                <li data-slot="mute-window-example" key={example}>
                  <bdi>{example}</bdi>
                </li>
              ))}
            </ul>
          </div>
        )}
        {(wrong !== null || action.error != null) && (
          <p
            id={`${id}-wrong`}
            data-slot="mute-window-wrong"
            role="alert"
            className="m-0 text-destructive"
          >
            {wrong === "tooLong"
              ? say.tooLong(count.format(maxHours))
              : wrong
                ? say[wrong]
                : (action.error instanceof Error && action.error.message) || say.failed}
          </p>
        )}
      </DialogBody>
      <DialogFooter>
        <DialogClose
          render={<Button variant="outline" disabled={action.pending} focusableWhenDisabled />}
        >
          {say.cancel}
        </DialogClose>
        <Button type="submit" loading={action.pending}>
          {say.mute}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Silences alarms for some things and a set time, with a reason. It silences nothing by itself. */
export const MuteWindowDialog = forwardRef<HTMLDivElement, MuteWindowDialogProps>(
  function MuteWindowDialog(
    {
      open: openProp,
      defaultOpen = false,
      onOpenChange,
      children,
      scope,
      lengths,
      value,
      defaultValue,
      preview,
      maxHours,
      onMute,
      locale,
      timeZone,
      labels,
      ...props
    },
    ref,
  ) {
    const say = { ...muteWindowWords, ...labels };
    const [open, setOpen] = useControllableState<boolean, never[]>({
      value: openProp,
      defaultValue: defaultOpen,
      name: "open",
    });
    const actions = useRef<{ close: () => void; unmount: () => void } | null>(null);
    const busyRef = useRef<object | null>(null);
    const form = useRef<HTMLDivElement>(null);
    return (
      <Dialog
        open={open}
        actionsRef={actions}
        onOpenChange={(next, details) => {
          if (!next && busyRef.current) {
            details.cancel();
            return;
          }
          onOpenChange?.(next, details);
          if (!details.isCanceled) setOpen(next);
        }}
      >
        {children && <DialogTrigger render={children} />}
        <DialogContent
          ref={ref}
          // The focus starts on the chosen length.
          initialFocus={() =>
            form.current?.querySelector<HTMLElement>("[role=radio][tabindex='0']") ?? true
          }
          {...props}
        >
          <DialogHeader>
            <DialogTitle>{say.title}</DialogTitle>
          </DialogHeader>
          <div ref={form} data-slot="mute-window-content" className="contents">
            <Form
              {...{
                scope,
                lengths,
                value,
                defaultValue,
                preview,
                maxHours,
                onMute,
                locale,
                timeZone,
                labels,
              }}
              open={open}
              busyRef={busyRef}
              close={() => actions.current?.close()}
            />
          </div>
        </DialogContent>
      </Dialog>
    );
  },
);

export interface MuteStripLabels {
  /** Default "Quiet from 22:00". */
  planned: (time: string) => string;
  /** Default "Quiet until 14:00". */
  running: (time: string) => string;
  /** Default "Ends in 10 min". */
  soon: (minutes: string) => string;
  /** Read out when the time is up. Default "Alarms ring again". */
  over: string;
  /** Default "End". */
  end: string;
  /** Default "30 min longer". */
  extend: (minutes: string) => string;
  /** Default "That didn't work. Try again.". */
  failed: string;
}

export interface MuteStripOwnProps {
  from: number | string | Date;
  to: number | string | Date;
  /** Who muted. */
  by?: string | undefined;
  reason?: string | undefined;
  /** Ends it now. */
  onEnd?: (() => unknown) | undefined;
  /** Makes it longer by these minutes. */
  onExtend?: ((minutes: number) => unknown) | undefined;
  /** Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Default: the visitor's. */
  timeZone?: string | undefined;
  /** The time on the server, for its HTML. After that the reader's clock counts. */
  now?: number | string | Date | undefined;
  labels?: Partial<MuteStripLabels> | undefined;
}

export type MuteStripProps = MuteStripOwnProps &
  Omit<PartProps<"div">, keyof MuteStripOwnProps | "children">;

/** A window that runs or is planned, with End and more time. Once it has ended it is gone. */
export const MuteStrip = forwardRef<HTMLElement, MuteStripProps>(function MuteStrip(
  {
    from,
    to,
    by,
    reason,
    onEnd,
    onExtend,
    locale: givenLocale,
    timeZone: givenZone,
    now,
    labels,
    className,
    ...props
  },
  ref,
) {
  const say = { ...muteStripWords, ...labels };
  const { locale, timeZone } = useDateSettings({ locale: givenLocale, timeZone: givenZone });
  const clock = useNow({ every: "second", now });
  const begin = new Date(from).getTime();
  const end = new Date(to).getTime();
  const planned = clock !== null && clock < begin;
  const ended = clock !== null && clock >= end;
  const soon = clock !== null && !planned && !ended && end - clock <= 600_000;
  const minutes = new Intl.NumberFormat(locale).format(
    soon ? Math.ceil((end - clock) / 60_000) : 0,
  );

  const { announce, region } = useAnnounce({ delay: 100 });
  // Where the focus goes when the strip goes from under it.
  const held = useRef(false);
  const after = useRef<HTMLSpanElement>(null);
  // Each end is said once to be near, and that it is over only by a strip that was there before.
  const said = useRef<number | "on" | "over" | null>(null);
  useEffect(() => {
    if (clock === null) return;
    const before = said.current;
    said.current = ended ? "over" : soon ? end : "on";
    if (before === said.current) return;
    if (soon) announce(say.soon(minutes));
    if (!ended || before === null) return;
    announce(say.over);
    if (held.current) after.current?.focus({ preventScroll: true });
    held.current = false;
  });
  const action = useAsyncAction(
    async (_, what: "end" | "extend") => {
      await (what === "end" ? onEnd?.() : onExtend?.(30));
    },
    { failedMessage: say.failed },
  );
  const time = timeWithDay(planned ? begin : end, { now: clock, locale, timeZone });

  const strip = usePart(
    "div",
    "mute-strip",
    cn(
      "wrap-anywhere flex w-full min-w-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-border bg-muted px-3 py-2 text-foreground text-sm",
      soon && "border-warning",
      className,
    ),
    {
      ...props,
      children: (
        <>
          <BellOffIcon data-slot="mute-strip-icon" aria-hidden="true" className="size-4 shrink-0" />
          <span data-slot="mute-strip-text" className="min-w-0 flex-1 basis-40">
            <strong data-slot="mute-strip-time" suppressHydrationWarning>
              {planned ? say.planned(time) : say.running(time)}
            </strong>
            {by && (
              <>
                , <bdi>{by}</bdi>
              </>
            )}
            {reason && (
              <span data-slot="mute-strip-reason" className="block text-muted-foreground">
                <bdi>{reason}</bdi>
              </span>
            )}
            {soon && (
              <span data-slot="mute-strip-soon" className="block font-medium">
                {say.soon(minutes)}
              </span>
            )}
            {action.error != null && (
              <span data-slot="mute-strip-failed" role="alert" className="block text-destructive">
                {(action.error instanceof Error && action.error.message) || say.failed}
              </span>
            )}
          </span>
          <span data-slot="mute-strip-actions" className="flex flex-wrap gap-2 empty:hidden">
            {onExtend && (
              <Button
                variant="outline"
                size="sm"
                loading={action.pending}
                onClick={() => action.run("extend")}
              >
                {say.extend("30")}
              </Button>
            )}
            {onEnd && (
              <Button size="sm" loading={action.pending} onClick={() => action.run("end")}>
                {say.end}
              </Button>
            )}
          </span>
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "data-state": planned ? "planned" : soon ? "soon" : "running",
      onFocus: () => {
        held.current = true;
      },
      // Later: some browsers also send this for a button that is just being taken away.
      onBlur: ({ target }: FocusEvent) =>
        queueMicrotask(() => {
          if (target.isConnected && !target.matches(":focus")) held.current = false;
        }),
    },
  );
  return (
    <>
      {region}
      <span ref={after} tabIndex={-1} data-slot="mute-strip-after" className="sr-only" />
      {!ended && strip}
    </>
  );
});
