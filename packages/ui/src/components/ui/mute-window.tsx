"use client";

import { cn } from "cn";
import { BellOffIcon } from "lucide-react";
import {
  type FocusEvent,
  type FormEvent,
  type ForwardedRef,
  forwardRef,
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
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { muteStripWords, muteWindowWords } from "../../lib/mute-window-words.js";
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

export interface MuteValue {
  /** When it begins; `null` for now. */
  from: number | null;
  to: number;
  reason: string;
  exceptCritical: boolean;
}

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
  /** The time now. Default: the clock. */
  now?: number | Date | undefined;
  /** Its words, for another language. */
  labels?: Partial<MuteWindowLabels> | undefined;
}

export type MuteWindowDialogProps = MuteWindowDialogOwnProps &
  Omit<PartProps<"div">, keyof MuteWindowDialogOwnProps>;

const pad = (n: number) => String(n).padStart(2, "0");
/** What a datetime-local field holds, in the reader's zone. */
const local = (time: number) => {
  const d = new Date(time);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

type FormProps = Omit<
  MuteWindowDialogOwnProps,
  "open" | "defaultOpen" | "onOpenChange" | "children"
> & {
  onBusy: (busy: boolean) => void;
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
  locale,
  now,
  labels,
  onBusy,
  close,
}: FormProps) {
  const say = { ...muteWindowWords, ...labels };
  const count = new Intl.NumberFormat(useFormatLocale(locale));
  const id = useId();
  const clock = () => (now === undefined ? Date.now() : new Date(now).getTime());
  const start = value ?? defaultValue;
  const [minutes, setMinutes] = useState(() =>
    start
      ? Math.round((start.to - (start.from ?? clock())) / 60_000)
      : lengths.includes(60)
        ? 60
        : (lengths[0] ?? 60),
  );
  const [from, setFrom] = useState(() => (start?.from ? local(start.from) : ""));
  const [reason, setReason] = useState(start?.reason ?? "");
  const [except, setExcept] = useState(start?.exceptCritical ?? true);
  const [wrong, setWrong] = useState<string | null>(null);
  const reasonField = useRef<HTMLTextAreaElement>(null);
  const [seen, setSeen] = useState<MutePreview | null>(null);
  const { announce, region } = useAnnounce({ delay: 100 });

  /** The window as it stands, counted from the moment it is asked. */
  const window_ = (): MuteValue => {
    const begin = from ? new Date(from).getTime() : null;
    return {
      from: begin,
      to: (begin ?? clock()) + minutes * 60_000,
      reason: reason.trim(),
      exceptCritical: except,
    };
  };
  const look = useStableCallback(async (signal: AbortSignal) => {
    const found = await preview?.(window_(), signal);
    if (!found || signal.aborted) return;
    setSeen(found);
    announce(say.preview(count.format(found.total), count.format(found.critical)));
  });
  const asks = preview !== undefined;
  // biome-ignore lint/correctness/useExhaustiveDependencies: each change of the fields asks anew
  useEffect(() => {
    if (!asks) return;
    const controller = new AbortController();
    const timer = setTimeout(() => look(controller.signal).catch(() => {}), 500);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [asks, minutes, from, except, look]);

  // The form of a dialog that was closed meanwhile.
  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
    };
  }, []);
  const action = useAsyncAction(async (_, next: MuteValue) => {
    onBusy(true);
    try {
      await onMute(next);
    } finally {
      onBusy(false);
    }
    if (!gone.current) close();
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    const next = window_();
    if (minutes > maxHours * 60) return setWrong(say.tooLong(count.format(maxHours)));
    if (next.to <= clock()) return setWrong(say.past);
    if (!next.reason) {
      reasonField.current?.focus();
      return setWrong(say.noReason);
    }
    setWrong(null);
    action.run(next);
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
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </label>
        <label data-slot="mute-window-switch" className="flex min-h-6 min-w-0 items-center gap-2">
          <Switch checked={except} onCheckedChange={setExcept} />
          {say.exceptCritical}
        </label>
        {seen && (
          <div data-slot="mute-window-preview" className="wrap-anywhere rounded-lg bg-muted p-3">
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
          <p data-slot="mute-window-wrong" role="alert" className="m-0 text-destructive">
            {wrong ?? ((action.error instanceof Error && action.error.message) || say.failed)}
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
      now,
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
    const busy = useRef(false);
    const form = useRef<HTMLDivElement>(null);
    return (
      <Dialog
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
                now,
                labels,
              }}
              onBusy={(next) => {
                busy.current = next;
              }}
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
  /** The time now. Default: the clock. */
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
    soon ? Math.ceil((end - (clock ?? 0)) / 60_000) : 0,
  );

  const { announce, region } = useAnnounce({ delay: 100 });
  const said = useRef<number | null>(null);
  // Where the focus goes when the strip goes from under it.
  const held = useRef(false);
  const after = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!ended || !held.current) return;
    held.current = false;
    after.current?.focus();
  }, [ended]);
  useEffect(() => {
    if (!soon || said.current === end) return;
    said.current = end;
    announce(say.soon(minutes));
  });
  const action = useAsyncAction(async (_, what: "end" | "extend") => {
    await (what === "end" ? onEnd?.() : onExtend?.(30));
  });
  const time = new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(planned ? begin : end);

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
      onFocus: () => {
        held.current = true;
      },
      onBlur: (event: FocusEvent) => {
        if (event.relatedTarget) held.current = false;
      },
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
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-state": planned ? "planned" : soon ? "soon" : "running" },
  );
  return (
    <>
      {region}
      <span ref={after} tabIndex={-1} data-slot="mute-strip-after" className="sr-only" />
      {!ended && strip}
    </>
  );
});
