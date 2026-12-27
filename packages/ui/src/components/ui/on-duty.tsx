"use client";

import { cn } from "cn";
import { PhoneIcon, SendIcon, TriangleAlertIcon } from "lucide-react";
import { forwardRef, useEffect, useRef, useState } from "react";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { Button } from "./button.js";
import { ConfirmDialog } from "./confirm.js";

export interface DutyPerson {
  id: string;
  name: string;
  src?: string | undefined;
  role?: string | undefined;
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
  /** At the change, before new data. Default "Ben should be on duty since 22:00". */
  due: (name: string, since: string) => string;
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
  /** The time now. Default: the clock. */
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
  due: (name, since) => `${name} should be on duty since ${since}`,
  soon: (minutes) => `Changes in ${minutes} min`,
  standsInFor: (name) => `Stands in for ${name}`,
  both: (there, here) => `${there} (${here} your time)`,
  call: (name) => `Call ${name}`,
  write: (name) => `Write to ${name}`,
  standIn: (name) => `Stand in for ${name}`,
  standInTitle: (name) => `Stand in for ${name}?`,
  stale: (minutes) => `No news for ${minutes} min`,
};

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
  // Standing in can take the button away, and the dialog then has nowhere to give the focus back.
  const root = useRef<HTMLElement>(null);
  const merged = useMergedRefs(root, ref);
  const asked = useRef(false);
  useEffect(() => {
    const element = root.current;
    if (!asked.current || !element || element.querySelector("[data-stand-in]")) return;
    const { activeElement, body } = element.ownerDocument;
    if (activeElement !== body) return;
    asked.current = false;
    element.focus();
  });
  // The reader's zone is only known in the browser.
  const [here, setHere] = useState<string | null>(null);
  useEffect(() => setHere(new Intl.DateTimeFormat().resolvedOptions().timeZone), []);

  const time = (value: string | number | Date | undefined) => {
    if (value === undefined) return null;
    const in_ = (zone: string | undefined) =>
      new Intl.DateTimeFormat(locale, {
        hour: "numeric",
        minute: "2-digit",
        timeZone: zone,
      }).format(new Date(value));
    const there = in_(timeZone);
    const own = timeZone && here ? in_(here) : there;
    return own === there ? there : say.both(there, own);
  };

  const change = duty.next?.from ?? duty.until;
  const left = clock === null || change === undefined ? null : new Date(change).getTime() - clock;
  const due = left !== null && left <= 0 && duty.next?.person != null;
  const person = duty.now;
  const you = person !== null && person.id === self;
  const next = duty.next?.person?.name ?? null;
  const sentence = due
    ? say.due(duty.next?.person?.name ?? "", time(duty.next?.from) ?? "")
    : !person
      ? say.nobody(time(duty.next?.from ?? duty.until))
      : you
        ? say.you(time(duty.until), next)
        : say.onDuty(person.name, time(duty.until), next);
  const old = clock !== null && updatedAt !== undefined ? clock - new Date(updatedAt).getTime() : 0;
  const count = new Intl.NumberFormat(locale);
  const stale = old > staleAfter;
  const bad = !person || due;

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
      tabIndex: -1,
      ...props,
      children: (
        <>
          <div data-slot="on-duty-label" className="text-muted-foreground">
            {duty.label}
          </div>
          <div
            data-slot="on-duty-main"
            className={cn("flex min-w-0 items-center gap-3", stale && "opacity-60")}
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
              {left !== null && left > 0 && left <= 3_600_000 && (
                <span data-slot="on-duty-soon" className="font-medium" suppressHydrationWarning>
                  {say.soon(count.format(Math.ceil(left / 60_000)))}
                </span>
              )}
            </div>
          </div>
          {stale && (
            <p
              data-slot="on-duty-stale"
              className="m-0 text-muted-foreground"
              suppressHydrationWarning
            >
              {say.stale(count.format(Math.floor(old / 60_000)))}
            </p>
          )}
          {person && !you && (person.phone || person.href || onStandIn) && (
            <div
              data-slot="on-duty-actions"
              className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2"
            >
              {person.phone && (
                <a
                  data-slot="on-duty-call"
                  className={link}
                  href={`tel:${person.phone.replace(/[^\d+*#]/g, "")}`}
                >
                  <PhoneIcon
                    data-slot="on-duty-icon"
                    aria-hidden="true"
                    className="size-4 shrink-0"
                  />
                  {say.call(person.name)}
                </a>
              )}
              {person.href && (
                <a data-slot="on-duty-write" className={link} href={person.href}>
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
                  onOpenChange={() => {
                    asked.current = true;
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
      "data-size": size,
      "data-variant": variant,
      "data-state": bad ? "nobody" : you ? "you" : "on",
    },
  );
});
