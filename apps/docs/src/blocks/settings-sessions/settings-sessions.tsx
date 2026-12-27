"use client";

import { cn } from "cn";
import {
  Button,
  ConfirmPopover,
  ConfirmPopoverContent,
  ConfirmPopoverTrigger,
  type FormResult,
  InlineMessage,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelFooter,
  SettingsPanelHeader,
  type SettingsPanelProps,
  SettingsPanelTitle,
} from "glowyx-ui";
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  labels as ourLabels,
  locale as ourLocale,
  now as ourNow,
  sessions as ourSessions,
  timeZone as ourTimeZone,
  type Session,
  text,
} from "./settings-sessions-data";
import { nameOf, SessionRow, whyNot } from "./settings-sessions-row";
import { pretendToSignOut, pretendToSignOutOthers } from "./settings-sessions-sample";

interface Options {
  /** Aborted once nobody waits for the answer. */
  signal: AbortSignal;
}
/** What your server said. Nothing in return counts as a success. */
// biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
type Answer<Data = never> = Promise<FormResult<Data> | void>;

export interface SettingsSessionsProps extends Omit<SettingsPanelProps, "children" | "title"> {
  title?: ReactNode;
  description?: ReactNode;
  /** Everything that is signed in, in any order. */
  sessions?: readonly Session[];
  /** Signs one out. Its row goes once this has worked. Without it the section says that it is a sample. */
  onSignOut?: (id: string, options: Options) => Answer;
  /** Signs out everything but this device. */
  onSignOutOthers?: (options: Options) => Answer<{ signedOut?: number }>;
  /** How many rows show before the button for the rest. */
  shown?: number;
  /** From how many days on a row says that nobody uses it. */
  unusedAfter?: number;
  /** The time it is, for a page that stands still. Default: the clock. */
  now?: string;
  /** The level of the title. */
  headingLevel?: 2 | 3 | 4;
  labels?: Partial<typeof ourLabels>;
  locale?: string;
  /** Whose clock the times go by. */
  timeZone?: string;
}

const breaks = "wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal";

/** Every device and program that is signed in, and one press to end any of it. */
export function SettingsSessions({
  title = text.title,
  description = text.description,
  sessions: given,
  onSignOut,
  onSignOutOthers,
  shown = 8,
  unusedAfter = 90,
  now = given ? undefined : ourNow,
  headingLevel = 2,
  labels: ownLabels,
  locale = ourLocale,
  timeZone = ourTimeZone,
  // Settings Shell leads here by it.
  id = "devices",
  className,
  ...props
}: SettingsSessionsProps) {
  const sessions = given ?? ourSessions;
  const labels = { ...ourLabels, ...ownLabels };
  const Heading = `h${headingLevel}` as "h2";
  const isSample = onSignOut === undefined;
  const panel = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  /**
   * What was signed out here is gone, also before the page hears of it. With each stands when it was last
   * used: one that was used since then is still signed in, whatever the answer was.
   */
  const [gone, setGone] = useState<ReadonlyMap<string, string>>(new Map());
  const [isWhole, setIsWhole] = useState(false);
  const [hasDetails, setHasDetails] = useState(false);
  const [said, setSaid] = useState("");
  const [today] = useState(() => (now ? Date.parse(now) : Date.now()));
  const all = sessions
    .filter(({ id, lastActiveAt }) => {
      const last = gone.get(id);
      return last === undefined || Date.parse(lastActiveAt) > Date.parse(last);
    })
    .sort(
      (a, b) =>
        Number(b.isCurrent ?? false) - Number(a.isCurrent ?? false) ||
        Date.parse(b.lastActiveAt) - Date.parse(a.lastActiveAt),
    );
  const others = all.filter(({ isCurrent }) => !isCurrent);
  // One row less is no reason for a button.
  const rows = isWhole || all.length <= shown + 1 ? all : all.slice(0, shown);

  /** The row whose button takes the focus once the page has changed, or the title if there is none. */
  const [next, setNext] = useState<{ id: string | undefined }>();
  useEffect(() => {
    if (!next || !panel.current) return;
    const { activeElement, body } = panel.current.ownerDocument;
    // Somebody may be at another button by the time the answer is there, and press Enter just then.
    if (activeElement && activeElement !== body) return;
    const rows = panel.current.querySelectorAll<HTMLElement>("[data-session]");
    const row = [...rows].find(({ dataset }) => dataset.session === next.id);
    (row?.querySelector("button") ?? heading.current)?.focus();
  }, [next]);

  return (
    <SettingsPanel
      {...props}
      ref={panel}
      id={id}
      className={cn("wrap-break-word mx-auto max-w-3xl", className)}
    >
      <SettingsPanelHeader>
        <SettingsPanelTitle render={<Heading />} ref={heading} tabIndex={-1}>
          {title}
        </SettingsPanelTitle>
        {description && <SettingsPanelDescription>{description}</SettingsPanelDescription>}
      </SettingsPanelHeader>
      <SettingsPanelBody>
        <ul
          aria-label={labels.list}
          className="@container/rows flex min-w-0 flex-col divide-y divide-border"
        >
          {rows.map((session) => (
            <SessionRow
              key={session.id}
              session={session}
              end={async (options) => {
                setSaid("");
                const answer = await (onSignOut ?? pretendToSignOut)(session.id, options);
                return answer ?? { ok: true };
              }}
              onEnded={() => {
                const at = others.indexOf(session);
                setNext({ id: (others[at + 1] ?? others[at - 1])?.id });
                setGone((last) => new Map([...last, [session.id, session.lastActiveAt]]));
                setSaid(isSample ? labels.sample : labels.signedOut(nameOf(session)));
              }}
              {...{ hasDetails, unusedAfter, now, today, labels, locale, timeZone }}
            />
          ))}
        </ul>
        {others.length === 0 && <p className="text-muted-foreground text-sm">{labels.onlyHere}</p>}
        <div className="flex min-w-0 flex-wrap gap-2 empty:hidden">
          {rows.length < all.length && (
            <Button
              variant="outline"
              size="sm"
              className={breaks}
              onClick={() => {
                setNext({ id: all[shown]?.id });
                setIsWhole(true);
              }}
            >
              {labels.showAll(all.length)}
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            aria-expanded={hasDetails}
            className={cn(breaks, "-ms-3")}
            onClick={() => setHasDetails(!hasDetails)}
          >
            {hasDetails ? labels.hideDetails : labels.showDetails}
          </Button>
        </div>
        <InlineMessage size="md" tone={isSample ? "info" : "success"} live="polite">
          {said}
        </InlineMessage>
      </SettingsPanelBody>
      {others.length > 0 && (
        <SettingsPanelFooter>
          <ConfirmPopover
            onConfirm={async () => {
              setSaid("");
              const { signal } = new AbortController();
              const answer = await (onSignOutOthers ?? pretendToSignOutOthers)({ signal });
              if (answer && !answer.ok) {
                if (answer.canceled) return;
                throw new Error(whyNot(answer, labels));
              }
              setGone(
                (last) =>
                  new Map([
                    ...last,
                    ...others.map(({ id, lastActiveAt }) => [id, lastActiveAt] as const),
                  ]),
              );
              setNext({ id: undefined });
              setSaid(
                onSignOutOthers
                  ? labels.signedOutAll(answer?.data?.signedOut ?? null)
                  : labels.sample,
              );
            }}
            returnFocus={() => heading.current}
          >
            <ConfirmPopoverTrigger
              render={<Button variant="outline" size="sm" className={breaks} />}
            >
              {labels.signOutAll(others.length)}
            </ConfirmPopoverTrigger>
            <ConfirmPopoverContent
              variant="destructive"
              title={labels.askAll(others.length)}
              description={labels.askAllText}
              action={labels.doAll(others.length)}
              cancel={labels.cancel}
              labels={{ failed: labels.offline, retry: labels.retry }}
            />
          </ConfirmPopover>
        </SettingsPanelFooter>
      )}
    </SettingsPanel>
  );
}
