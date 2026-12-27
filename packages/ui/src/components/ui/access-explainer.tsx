"use client";

import { cn } from "cn";
import { CheckIcon, ChevronDownIcon, CircleIcon, XIcon } from "lucide-react";
import { type ForwardedRef, forwardRef, type ReactNode, useEffect, useRef, useState } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useToday } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { accessDay } from "../../lib/access-day.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import { refusalText, runOrRefuse } from "../../lib/refusal-text.js";
import type { RightSource } from "../../lib/right-source.js";
import { runsScript } from "../../lib/script-address.js";
import type { InstantLike, TimeZoneId } from "../../lib/time-zone.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { Button } from "./button.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import { Skeleton } from "./skeleton.js";

export type AccessResult = "allowed" | "own" | "denied" | "unknown";

export interface AccessStep {
  id: string;
  text: ReactNode;
  source: RightSource;
  effect: "allow" | "deny" | "none";
  /** This step decides. Of several the first counts, and none while the answer is unknown. */
  decides?: boolean | undefined;
  /** The last day on which it holds, such as "2027-05-03". */
  until?: string | undefined;
}

export interface AccessExplainerLabels {
  /** The first sentence, for each result. */
  allowed: (person: ReactNode, right: string, thing: ReactNode) => ReactNode;
  own: (person: ReactNode, right: string, thing: ReactNode) => ReactNode;
  denied: (person: ReactNode, right: string, thing: ReactNode) => ReactNode;
  unknown: (person: ReactNode, right: string, thing: ReactNode) => ReactNode;
  why: string;
  decides: string;
  allows: string;
  denies: string;
  noEffect: string;
  /** Where a step comes from: a group, a role, a rule. */
  source: (kind: RightSource["kind"], name: ReactNode) => ReactNode;
  until: (day: string) => string;
  ended: (day: string) => string;
  more: (count: number) => string;
  ask: string;
  asked: string;
  askFailed: string;
  loading: string;
  error: string;
  retry: string;
}

const kinds = { own: "Own right", role: "Role", group: "Group", above: "From above", rule: "Rule" };

const defaultLabels: AccessExplainerLabels = {
  allowed: (person, right, thing) => (
    <>
      {person} can {right} {thing}
    </>
  ),
  own: (person, right, thing) => (
    <>
      {person} can {right} {thing}, but only what is their own
    </>
  ),
  denied: (person, right, thing) => (
    <>
      {person} can't {right} {thing}
    </>
  ),
  unknown: (person, right, thing) => (
    <>
      It couldn't be worked out whether {person} can {right} {thing}
    </>
  ),
  why: "Why",
  decides: "This decides",
  allows: "Allows",
  denies: "Refuses",
  noEffect: "Changes nothing",
  source: (kind, name) => (
    <>
      {kinds[kind]}: {name}
    </>
  ),
  until: (day) => `until ${day}`,
  ended: (day) => `ended on ${day}`,
  more: (count) => `${count} more ${count === 1 ? "was" : "were"} looked at`,
  ask: "Ask for access",
  asked: "Access was asked for",
  askFailed: "That didn't work",
  loading: "Working out who can do what",
  error: "The rights couldn't be loaded",
  retry: "Try again",
};

export interface AccessExplainerOwnProps {
  /** Whom it is about. */
  person: { id: string; name: string; src?: string | undefined };
  /**
   * What it is about. Name what the reader mustn't know in words such as "a folder you can't see", and
   * give it an `id`: two of them have the same name then. `kind` is a word such as "folder".
   */
  thing: {
    id?: string | undefined;
    name: string;
    kind?: string | undefined;
    href?: string | undefined;
  };
  /** The right, as it reads in a sentence: "open", "delete". */
  right: string;
  /** The answer. */
  result: AccessResult;
  /** What was looked at, in order. Default none. */
  steps?: readonly AccessStep[] | undefined;
  /** Asks for the access. It shows a button unless the answer is allowed. Default none. */
  onAsk?: (() => unknown) | undefined;
  /** Whether the answer has come. Default `"ready"`. */
  status?: "ready" | "loading" | "error" | undefined;
  /** Tries again after a failure. It shows a button. Default none. */
  onRetry?: (() => void) | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The language of days. Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Whose day it is. Default: that of DateSettingsProvider, else the visitor's. */
  timeZone?: TimeZoneId | undefined;
  /** The time on the server. Default none. */
  now?: InstantLike | undefined;
  /** The words, for another language. */
  labels?: Partial<AccessExplainerLabels> | undefined;
}

export type AccessExplainerProps = Omit<
  PartProps<"div">,
  keyof AccessExplainerOwnProps | "children"
> &
  AccessExplainerOwnProps;

const sizes = { sm: "text-[0.8125rem]/5", md: "text-sm", lg: "text-base" };

const marks = {
  allow: [CheckIcon, "border-success text-success"],
  deny: [XIcon, "border-destructive text-destructive"],
  none: [CircleIcon, "border-input border-dashed text-muted-foreground [&>svg]:size-2"],
} as const;

/**
 * Says why somebody can or can't open a thing, and which group, role or rule decides it. It works
 * nothing out: it shows the steps that the app gives it.
 */
export const AccessExplainer = forwardRef<HTMLDivElement, AccessExplainerProps>(
  function AccessExplainer(
    {
      person,
      thing,
      right,
      result,
      steps = [],
      onAsk,
      status = "ready",
      onRetry,
      size = "md",
      locale: ownLocale,
      timeZone: ownZone,
      now: ownNow,
      labels,
      className,
      ...props
    },
    forwardedRef,
  ) {
    const words = { ...defaultLabels, ...labels };
    const settings = { locale: ownLocale, timeZone: ownZone, now: ownNow };
    const { locale, timeZone, now } = useDateSettings(settings);
    const today = useToday({ timeZone, now });
    const { announce, region } = useAnnounce();
    const root = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(root, forwardedRef);
    const [asked, setAsked] = useState<string | null>(null);
    // Asked for one thing is not asked for the next.
    const about = JSON.stringify([person.id, thing.id, thing.href, thing.name, right]);
    const action = useAsyncAction(() => runOrRefuse(() => onAsk?.()));

    // A late answer to a question about something else says nothing.
    useIsomorphicLayoutEffect(
      () => () => {
        action.cancel();
        action.reset();
      },
      [about],
    );

    // What has arrived after a wait is said, since nothing else tells of it.
    const before = useRef(status);
    useEffect(() => {
      const last = before.current;
      before.current = status;
      if (last !== "loading" || status === "loading") return;
      const sentence = root.current?.querySelector("[data-slot=access-explainer-sentence]");
      announce(sentence?.textContent ?? "");
    });

    const decisive = result === "unknown" ? undefined : steps.find((step) => step.decides)?.id;
    const path = steps.filter((step) => step.effect !== "none" || step.id === decisive);
    const rest = steps.filter((step) => !path.includes(step));
    // What had the focus may go: a button that has done its work, a step, or the address of one. So it
    // is looked for each time.
    useFocusHandover(root, {}, () => root.current);
    const name = (
      <bdi data-slot="access-explainer-name" className="font-semibold">
        {person.name}
      </bdi>
    );
    const named =
      thing.href && !runsScript(thing.href) ? (
        <a
          data-slot="access-explainer-thing"
          href={thing.href}
          className="rounded-sm font-semibold underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
        >
          <bdi>{thing.name}</bdi>
        </a>
      ) : (
        <bdi data-slot="access-explainer-thing" className="font-semibold">
          {thing.name}
        </bdi>
      );

    const what = thing.kind ? (
      <>
        {named}{" "}
        <span data-slot="access-explainer-kind" className="text-muted-foreground">
          ({thing.kind})
        </span>
      </>
    ) : (
      named
    );

    const list = (of: readonly AccessStep[], label: string) => (
      <ol
        data-slot="access-explainer-list"
        // Safari takes a list without the browser's own numbers for no list.
        // biome-ignore lint/a11y/noRedundantRoles: see above
        role="list"
        aria-label={label}
        className="flex min-w-0 list-none flex-col gap-3"
      >
        {of.map((step, at) => {
          const [Icon, tone] = marks[step.effect];
          const decides = step.id === decisive;
          const source = <bdi data-slot="access-explainer-label">{step.source.label}</bdi>;
          return (
            <li
              key={step.id}
              data-slot="access-explainer-step"
              data-effect={step.effect}
              data-decides={decides ? "" : undefined}
              className="relative flex min-w-0 gap-3"
            >
              {at < of.length - 1 && (
                <span
                  aria-hidden="true"
                  data-slot="access-explainer-line"
                  className="absolute start-3 top-7 -bottom-3 border-border border-s-2"
                />
              )}
              <span
                aria-hidden="true"
                data-slot="access-explainer-mark"
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full border-2 bg-card [print-color-adjust:exact] [&>svg]:size-3.5",
                  tone,
                )}
              >
                <Icon />
              </span>
              <div
                data-slot="access-explainer-body"
                className={cn(
                  "min-w-0 flex-1",
                  decides && "-my-1 rounded-md border-2 border-foreground px-2 py-1",
                )}
              >
                {decides && (
                  <p data-slot="access-explainer-decides" className="font-semibold">
                    {words.decides}
                  </p>
                )}
                <p data-slot="access-explainer-text">{step.text}</p>
                <p data-slot="access-explainer-source" className="text-muted-foreground">
                  <span data-slot="access-explainer-effect" className="sr-only">
                    {step.effect === "allow"
                      ? words.allows
                      : step.effect === "deny"
                        ? words.denies
                        : words.noEffect}
                    {". "}
                  </span>
                  {words.source(
                    step.source.kind,
                    step.source.href && !runsScript(step.source.href) ? (
                      <a
                        data-slot="access-explainer-link"
                        href={step.source.href}
                        className="inline-block min-h-6 rounded-sm underline underline-offset-4 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
                      >
                        {source}
                      </a>
                    ) : (
                      source
                    ),
                  )}
                  {step.until !== undefined && (
                    <span data-slot="access-explainer-until" suppressHydrationWarning>
                      {`, ${accessDay(step.until, { locale, timeZone, today }, words)}`}
                    </span>
                  )}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    );

    const content: ReactNode =
      status === "loading" ? (
        <div data-slot="access-explainer-loading" className="flex flex-col gap-3">
          <span data-slot="access-explainer-hidden-text" className="sr-only">
            {words.loading}
          </span>
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : status === "error" ? (
        <div data-slot="access-explainer-error" className="flex flex-col items-start gap-2">
          <p data-slot="access-explainer-sentence">{words.error}</p>
          {onRetry && (
            <Button variant="outline" size={size} onClick={onRetry}>
              {words.retry}
            </Button>
          )}
        </div>
      ) : (
        <>
          <div data-slot="access-explainer-head" className="flex min-w-0 items-start gap-3">
            <Avatar size="sm" aria-hidden="true">
              {person.src && <AvatarImage src={person.src} alt="" />}
              <AvatarFallback>{initialsOf(person.name)}</AvatarFallback>
            </Avatar>
            <h3 data-slot="access-explainer-sentence" className="min-w-0 flex-1 text-balance">
              {words[result](name, right, what)}
            </h3>
          </div>
          {path.length > 0 && list(path, words.why)}
          {rest.length > 0 && (
            <Collapsible>
              <CollapsibleTrigger
                render={<Button variant="ghost" size="sm" className="self-start" />}
              >
                {words.more(rest.length)}
                <ChevronDownIcon data-slot="access-explainer-icon" aria-hidden="true" />
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div data-slot="access-explainer-rest" className="pt-3">
                  {list(rest, words.more(rest.length))}
                </div>
              </CollapsibleContent>
            </Collapsible>
          )}
          {onAsk && result !== "allowed" && (
            <div data-slot="access-explainer-ask" className="flex flex-wrap items-center gap-2">
              <Button
                size={size}
                loading={action.pending}
                disabled={asked === about}
                focusableWhenDisabled
                onClick={async () => {
                  const answer = await action.run();
                  if (!answer.ok) return;
                  setAsked(about);
                  announce(words.asked);
                }}
              >
                {words.ask}
              </Button>
              {asked === about && (
                <span data-slot="access-explainer-asked" className="text-muted-foreground">
                  {words.asked}
                </span>
              )}
              {action.error !== null && (
                <span data-slot="access-explainer-failed" role="alert" className="text-destructive">
                  {refusalText(action.error, words.askFailed)}
                </span>
              )}
            </div>
          )}
        </>
      );

    return usePart(
      "div",
      "access-explainer",
      cn(
        "flex w-full min-w-0 flex-col gap-3 rounded-sm text-foreground wrap-anywhere focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
        sizes[size],
      ),
      {
        className,
        tabIndex: -1,
        ...props,
        children: (
          <>
            {content}
            {region}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      { "data-result": status === "ready" ? result : undefined, "data-status": status },
    );
  },
);
