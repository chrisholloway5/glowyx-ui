"use client";

import { cn } from "cn";
import { PhoneIcon, SendIcon, TriangleAlertIcon } from "lucide-react";
import { type FocusEvent, forwardRef, useEffect, useRef, useState } from "react";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import { phoneHref } from "../../lib/place-facts.js";
import { runsScript } from "../../lib/script-address.js";
import { timeWithDay } from "../../lib/time-with-day.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { Button } from "./button.js";
import { ConfirmDialog } from "./confirm.js";

export interface DutyPerson {
  id: string;
  name: string;
  src?: string | undefined;
  role?: string | undefined;
  /** As it is written: "+44 (0)20 7946 0000 ext. 12". Without a number in it there is no link. */
  phone?: string | undefined;
  /** Where to write to them. */
  href?: string | undefined;
  /** The name of whoever they stand in for. */
  standsInFor?: string | undefined;
}

export interface Duty {
  /** What they are on duty for. */
  label: string;
  now: DutyPerson | null;
  until?: string | number | Date | undefined;
  next?: { person: DutyPerson | null; from: string | number | Date } | undefined;
}

export interface OnDutyLabels {
  /** Default "On duty: Ana Silva, until 22:00, then Ben". */
  onDuty: (name: string, until: string | null, next: string | null) => string;
  /** When it is the reader. Default "You are on duty, until 22:00, then Ben". */
  you: (until: string | null, next: string | null) => string;
  /** Default "Nobody until 22:00". */
  nobody: (until: string | null) => string;
  /** Who comes next, "nobody" for `null`, and when, if it isn't at once. Default "Ben from 23:00". */
  next: (name: string | null, from: string | null) => string;
  /** At the change, before new data. Default "Ben should be on duty since 22:00". */
  due: (name: string, since: string) => string;
  /** When that is the reader. Default "You should be on duty since 22:00". */
  youDue: (since: string) => string;
  /** After the end, when nobody is known to follow. Default "Ana Silva was on duty until 22:00". */
  was: (name: string, until: string) => string;
  /** Within the last hour. Default "Changes in 20 min". */
  soon: (minutes: string) => string;
  /** Default "Stands in for Ana". */
  standsInFor: (name: string) => string;
  /** A time in another zone. Default "22:00 (16:00 your time)". */
  both: (there: string, here: string) => string;
  /** Default "Call Ana Silva". */
  call: (name: string) => string;
  /** Default "Write to Ana Silva". */
  write: (name: string) => string;
  /** The button. Default "Stand in for Ana". */
  standIn: (name: string) => string;
  /** The question before it. Default "Stand in for Ana?". */
  standInTitle: (name: string) => string;
  /** Default "No news for 4 min". */
  stale: (minutes: string) => string;
}

export interface OnDutyOwnProps {
  duty: Duty;
  /** Takes over, after a question. A promise makes the button load. */
  onStandIn?: (() => unknown) | undefined;
  /** The reader's own id. Default none. */
  self?: string | undefined;
  /** Default `"card"`. */
  variant?: "row" | "card" | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** When the data came. */
  updatedAt?: string | number | Date | undefined;
  /** Milliseconds after which the data look old. Default `120000`. */
  staleAfter?: number | undefined;
  /** The language of times and numbers. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The zone of the duty. Another zone than the reader's is told as both. Default: the reader's. */
  timeZone?: string | undefined;
  /** The time on the server, for its HTML. After that the reader's clock counts. */
  now?: string | number | Date | undefined;
  /** Its words, for another language. */
  labels?: Partial<OnDutyLabels> | undefined;
}

export type OnDutyProps = OnDutyOwnProps &
  Omit<PartProps<"div">, keyof OnDutyOwnProps | "children">;

const tail = (until: string | null, next: string | null) =>
  `${until ? `, until ${until}` : ""}${next ? `, then ${next}` : ""}`;

const defaults: OnDutyLabels = {
  onDuty: (name, until, next) => `On duty: ${name}${tail(until, next)}`,
  you: (until, next) => `You are on duty${tail(until, next)}`,
  nobody: (until) => (until ? `Nobody until ${until}` : "Nobody is on duty"),
  next: (name, from) => `${name ?? "nobody"}${from ? ` from ${from}` : ""}`,
  due: (name, since) => `${name} should be on duty since ${since}`,
  youDue: (since) => `You should be on duty since ${since}`,
  was: (name, until) => `${name} was on duty until ${until}`,
  soon: (minutes) => `Changes in ${minutes} min`,
  standsInFor: (name) => `Stands in for ${name}`,
  both: (there, here) => `${there} (${here} your time)`,
  call: (name) => `Call ${name}`,
  write: (name) => `Write to ${name}`,
  standIn: (name) => `Stand in for ${name}`,
  standInTitle: (name) => `Stand in for ${name}?`,
  stale: (minutes) => `No news for ${minutes} min`,
};

/** No link for what isn't a number: a wrong one would call a stranger. */
function callHref(phone: string | undefined) {
  try {
    return phoneHref(phone);
  } catch {
    return undefined;
  }
}

const HOUR = 3_600_000;
const sizes = { sm: "gap-2 text-sm", md: "gap-3 text-sm", lg: "gap-4 text-base" };
const link = "inline-flex min-h-6 items-center gap-1.5 underline underline-offset-4";

/** Who is on duty now, until when, who comes next, and how to reach or stand in for them. */
export const OnDuty = forwardRef<HTMLElement, OnDutyProps>(function OnDuty(
  {
    duty,
    onStandIn,
    self,
    variant = "card",
    size = "md",
    updatedAt,
    staleAfter = 120_000,
    locale: givenLocale,
    timeZone: givenZone,
    now,
    labels,
    className,
    ...props
  },
  ref,
) {
  const say = { ...defaults, ...labels };
  const { locale, timeZone } = useDateSettings({ locale: givenLocale, timeZone: givenZone });
  const clock = useNow({ every: "minute", now });
  const root = useRef<HTMLElement>(null);
  const merged = useMergedRefs(root, ref);
  // The reader's zone is only known in the browser.
  const [here, setHere] = useState<string | null>(null);
  useEffect(() => setHere(new Intl.DateTimeFormat().resolvedOptions().timeZone), []);

  const time = (value: string | number | Date) => {
    const in_ = (zone: string | undefined) =>
      timeWithDay(value, { now: clock, locale, timeZone: zone });
    const there = in_(timeZone);
    const own = timeZone && here ? in_(here) : there;
    return own === there ? there : say.both(there, own);
  };

  const { next } = duty;
  const passed = (value: string | number | Date | undefined) =>
    value !== undefined && clock !== null && new Date(value).getTime() <= clock;
  // Who is on duty now, as far as the plan says. What really is, only new data can tell.
  const end = duty.now ? (duty.until ?? next?.from) : (next?.from ?? duty.until);
  const isOver = passed(end);
  const due = isOver && passed(next?.from) ? (next?.person ?? null) : null;
  const isGap = isOver && next !== undefined && !passed(next.from);
  const person = due ?? (isGap ? null : duty.now);
  const you = person !== null && person.id === self;

  const until = end === undefined || isOver ? null : time(end);
  const later = next && new Date(next.from).getTime() > new Date(end ?? next.from).getTime();
  const then = next ? say.next(next.person?.name ?? null, later ? time(next.from) : null) : null;
  const sentence = due
    ? (you ? say.youDue : (since: string) => say.due(due.name, since))(time(next?.from ?? 0))
    : !person
      ? say.nobody(isGap ? time(next.from) : until)
      : isOver && end !== undefined
        ? say.was(person.name, time(end))
        : you
          ? say.you(until, then)
          : say.onDuty(person.name, until, then);
  const left = end === undefined || clock === null ? 0 : new Date(end).getTime() - clock;
  const old = clock !== null && updatedAt !== undefined ? clock - new Date(updatedAt).getTime() : 0;
  const count = new Intl.NumberFormat(locale);
  const stale = old > staleAfter;
  const bad = !person || isOver;
  const phone = callHref(person?.phone);
  const href = runsScript(person?.href) ? undefined : person?.href;

  useFocusHandover(root, `${person?.id} ${you} ${phone}`, () => root.current);
  // The question before standing in stands elsewhere on the page. What it is confirmed for can take
  // the button away, and then it has nowhere to give the focus back.
  const asked = useRef(false);
  useEffect(() => {
    const element = root.current;
    if (!asked.current || !element || element.querySelector("[data-stand-in]")) return;
    asked.current = false;
    const { activeElement, body } = element.ownerDocument;
    if (activeElement === body) element.focus();
  });

  return usePart(
    "div",
    "on-duty",
    cn(
      "wrap-anywhere flex min-w-0 flex-col text-foreground",
      variant === "card" && "rounded-xl border border-border bg-card p-4",
      sizes[size],
      className,
    ),
    {
      ...props,
      children: (
        <>
          <div data-slot="on-duty-label" className="text-muted-foreground">
            {duty.label}
          </div>
          <div
            data-slot="on-duty-main"
            className={cn("flex min-w-0 items-center gap-3", stale && "text-muted-foreground")}
          >
            {person ? (
              <Avatar size={size === "lg" ? "lg" : "md"}>
                {person.src && <AvatarImage src={person.src} alt="" />}
                <AvatarFallback>{initialsOf(person.name)}</AvatarFallback>
              </Avatar>
            ) : (
              <TriangleAlertIcon
                data-slot="on-duty-mark"
                aria-hidden="true"
                className="size-6 shrink-0 text-destructive"
              />
            )}
            <div data-slot="on-duty-text" className="flex min-w-0 flex-col">
              <p
                data-slot="on-duty-sentence"
                suppressHydrationWarning
                className={cn("m-0 font-medium", bad && "text-destructive")}
              >
                {sentence}
              </p>
              {person?.role && (
                <span data-slot="on-duty-role" className="text-muted-foreground">
                  {person.role}
                </span>
              )}
              {person?.standsInFor && (
                <span data-slot="on-duty-stands-in">{say.standsInFor(person.standsInFor)}</span>
              )}
              {left > 0 && left <= HOUR && (
                <span data-slot="on-duty-soon" className="font-medium" suppressHydrationWarning>
                  {say.soon(count.format(Math.ceil(left / 60_000)))}
                </span>
              )}
            </div>
          </div>
          {stale && (
            <p data-slot="on-duty-stale" className="m-0 font-medium" suppressHydrationWarning>
              {say.stale(count.format(Math.floor(old / 60_000)))}
            </p>
          )}
          {person && !you && (phone || href || onStandIn) && (
            <div
              data-slot="on-duty-actions"
              className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2"
            >
              {phone && (
                <a data-slot="on-duty-call" className={link} href={phone}>
                  <PhoneIcon
                    data-slot="on-duty-icon"
                    aria-hidden="true"
                    className="size-4 shrink-0"
                  />
                  {say.call(person.name)}
                </a>
              )}
              {href && (
                <a data-slot="on-duty-write" className={link} href={href}>
                  <SendIcon
                    data-slot="on-duty-icon"
                    aria-hidden="true"
                    className="size-4 shrink-0 rtl:-scale-x-100"
                  />
                  {say.write(person.name)}
                </a>
              )}
              {onStandIn && (
                <ConfirmDialog
                  title={say.standInTitle(person.name)}
                  action={say.standIn(person.name)}
                  onOpenChange={(open) => {
                    if (open) asked.current = true;
                  }}
                  onConfirm={onStandIn}
                >
                  <Button
                    data-stand-in=""
                    variant="outline"
                    size="sm"
                    className="h-auto min-h-8 max-w-full whitespace-normal py-1 text-start"
                  >
                    {say.standIn(person.name)}
                  </Button>
                </ConfirmDialog>
              )}
            </div>
          )}
        </>
      ),
    },
    merged,
    {
      tabIndex: -1,
      // Back from the question, or gone on to something else.
      onFocus: ({ currentTarget, target }: FocusEvent) => {
        if (currentTarget.contains(target)) asked.current = false;
      },
      "data-size": size,
      "data-variant": variant,
      "data-state": bad ? "nobody" : you ? "you" : "on",
    },
  );
});
