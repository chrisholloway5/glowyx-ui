"use client";

import { cn } from "cn";
import {
  type FormResult,
  InlineMessage,
  Link,
  type PermissionStatusName,
  PreferenceMatrix,
  type PreferenceMatrixCell,
  type PreferenceMatrixProps,
  type PreferenceMatrixValue,
  SettingsLastChange,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelFooter,
  SettingsPanelHeader,
  SettingsPanelTitle,
} from "glowyx-ui";
import { type ComponentPropsWithoutRef, useEffect, useRef, useState } from "react";
import { BrowserPanel } from "./settings-notifications-browser";
import {
  type Notifications,
  type NotificationTimes,
  address as ourAddress,
  addressHref as ourAddressHref,
  groups as ourGroups,
  labels as ourLabels,
  locale as ourLocale,
  locks as ourLocks,
  notifications as ourNotifications,
  now as ourNow,
  pauses as ourPauses,
  timeZone as ourTimeZone,
  ways as ourWays,
} from "./settings-notifications-data";
import { PausePanel } from "./settings-notifications-pause";
import { pretend } from "./settings-notifications-sample";
import { TimesPanel } from "./settings-notifications-times";

/** One tick that was changed. */
export interface Tick {
  row: string;
  way: string;
  isOn: boolean;
}

/** What your server said. Nothing in return counts as a success. */
// biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
type Answer = Promise<FormResult<never> | void>;
interface Options {
  /** Aborted once nobody waits for the answer. */
  signal: AbortSignal;
}

export interface NotificationActions {
  /** One tick, or all that a tick over a way has changed. */
  saveTicks: (ticks: readonly Tick[]) => Answer;
  /** Holds everything back. Give back until when. */
  pause: (id: string, options: Options) => Promise<FormResult<{ until?: string }>>;
  goOn: (options: Options) => Answer;
  saveTimes: (times: NotificationTimes, options: Options) => Answer;
}

export interface SettingsNotificationsProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** What is saved now. */
  notifications?: Notifications;
  ways?: typeof ourWays;
  groups?: typeof ourGroups;
  locks?: typeof ourLocks;
  pauses?: typeof ourPauses;
  /** Where the mail goes. */
  address?: string;
  addressHref?: string;
  /** Since when mail to that address comes back: a moment. */
  bouncedSince?: string | null;
  /** Without them the section says that it is a sample. */
  actions?: NotificationActions;
  /** Whether it offers notes in this browser. */
  hasBrowser?: boolean;
  /** Shows one state of this browser, whatever it says itself. */
  browserState?: PermissionStatusName;
  /** Runs once this browser has said yes: ask it for its address then, and send that to your server. */
  onBrowserAllowed?: () => void;
  /** The time it is, for a page that stands still. Default: the clock. */
  now?: string;
  /** The level of the titles. */
  headingLevel?: 2 | 3 | 4;
  labels?: Partial<typeof ourLabels>;
  locale?: string;
  /** Whose clock the times go by. */
  timeZone?: string;
}

const cellOf = ({ row, way }: Tick): PreferenceMatrixCell => `${row}:${way}`;

const placeOf = (cell: string) => {
  const at = cell.lastIndexOf(":");
  return { row: cell.slice(0, at), way: cell.slice(at + 1) };
};

const withTicks = (on: PreferenceMatrixValue, ticks: readonly Tick[]) => {
  const next = { ...on };
  for (const { row, way, isOn } of ticks) next[row] = { ...next[row], [way]: isOn };
  return next;
};

/** What somebody is told about, by which way, and when it is quiet. */
export function SettingsNotifications({
  notifications: given,
  ways = ourWays,
  groups = ourGroups,
  locks = ourLocks,
  pauses = ourPauses,
  address = ourAddress,
  addressHref = ourAddressHref,
  bouncedSince = null,
  actions,
  hasBrowser = true,
  browserState,
  onBrowserAllowed,
  now = given ? undefined : ourNow,
  headingLevel = 2,
  labels: ownLabels,
  locale = ourLocale,
  timeZone = ourTimeZone,
  className,
  ...props
}: SettingsNotificationsProps) {
  const notifications = given ?? ourNotifications;
  const labels = { ...ourLabels, ...ownLabels };
  const Heading = `h${headingLevel}` as "h2";
  const isSample = actions === undefined;
  const { saveTicks, ...others } = actions ?? pretend;

  // What has worked here counts until the page hears of something newer.
  const [last, setLast] = useState({ of: notifications, is: notifications });
  const known = last.of === notifications ? last.is : notifications;
  const update = (change: (is: Notifications) => Partial<Notifications>) =>
    setLast((before) => {
      const is = before.of === notifications ? before.is : notifications;
      return { of: notifications, is: { ...is, ...change(is) } };
    });

  const [pending, setPending] = useState<readonly PreferenceMatrixCell[]>([]);
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({});
  const [said, setSaid] = useState<{ text: string; isWrong: boolean }>();
  const [isChanged, setIsChanged] = useState(false);

  const change: PreferenceMatrixProps["onValueChange"] = async (_, { cells, checked, row }) => {
    const ticks = cells.map((cell): Tick => ({ ...placeOf(cell), isOn: checked }));
    const mine = new Set<string>(ticks.map(cellOf));
    update((is) => ({ on: withTicks(is.on, ticks) }));
    setPending((before) => [...before, ...cells]);
    setErrors((before) =>
      Object.fromEntries(
        Object.entries(before).filter(([id]) => !ticks.some((tick) => tick.row === id)),
      ),
    );
    setSaid(undefined);
    const answer = await saveTicks(ticks).catch(() => ({ ok: false as const }));
    setPending((before) => before.filter((cell) => !mine.has(cell)));
    if (!answer || answer.ok) {
      if (isSample) setSaid({ text: labels.sample, isWrong: false });
      else {
        update(() => ({ changedAt: new Date().toISOString() }));
        setIsChanged(true);
      }
      return;
    }
    // Only these go back: others may have been changed meanwhile.
    update((is) => ({
      on: withTicks(
        is.on,
        ticks.map((tick) => ({ ...tick, isOn: !checked })),
      ),
    }));
    const why = ("message" in answer && answer.message) || labels.notSaved;
    if (row !== null) setErrors((before) => ({ ...before, [row]: why }));
    else setSaid({ text: labels.manyNotSaved(ticks.length), isWrong: true });
  };

  // The link at the foot of a mail names the row that the mail came from.
  const matrix = useRef<HTMLDivElement>(null);
  const ids = groups.flatMap(({ rows }) => rows.map(({ id }) => id)).join(" ");
  useEffect(() => {
    const go = () => {
      const index = ids.split(" ").indexOf(decodeURIComponent(window.location.hash.slice(1)));
      const rows = matrix.current?.querySelectorAll("[data-slot=preference-matrix-row]");
      const tick = rows?.[index]?.querySelector<HTMLElement>("[role=checkbox]");
      if (!tick) return;
      tick.focus({ preventScroll: true });
      tick.closest("[data-slot=preference-matrix-row]")?.scrollIntoView({ block: "center" });
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, [ids]);

  // What can't be turned off is on, also where the server leaves it out.
  const always = Object.keys(locks).map((cell): Tick => ({ ...placeOf(cell), isOn: true }));
  const day = (moment: string) =>
    new Intl.DateTimeFormat(locale, { month: "long", day: "numeric", timeZone }).format(
      new Date(moment),
    );
  const panel = { isSample, labels, Heading, locale };
  return (
    <div
      {...props}
      className={cn(
        "wrap-break-word mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-6 text-foreground",
        className,
      )}
    >
      <PausePanel
        {...panel}
        until={known.pausedUntil}
        now={now}
        pauses={pauses}
        actions={others}
        onChange={(pausedUntil) => update(() => ({ pausedUntil }))}
        timeZone={timeZone}
      />
      <SettingsPanel>
        <SettingsPanelHeader>
          <SettingsPanelTitle render={<Heading />}>{labels.matrix}</SettingsPanelTitle>
          <SettingsPanelDescription>{labels.matrixText}</SettingsPanelDescription>
        </SettingsPanelHeader>
        <SettingsPanelBody>
          {bouncedSince && (
            <InlineMessage size="md" tone="warning" toneLabel={labels.warning}>
              {labels.bounced(address, day(bouncedSince))}{" "}
              <Link href={addressHref}>{labels.mendAddress}</Link>
            </InlineMessage>
          )}
          <PreferenceMatrix
            ref={matrix}
            label={labels.matrix}
            showLabel={false}
            columns={ways}
            groups={groups}
            value={withTicks(known.on, always)}
            onValueChange={change}
            locks={locks}
            pending={pending}
            errors={errors}
            toggleColumn
            headingLevel={(headingLevel + 1) as 3}
            labels={{
              cell: labels.tick,
              toggleColumn: labels.allOf,
              changes: labels.changes,
              notAvailable: labels.notAvailable,
              all: labels.all,
            }}
          />
          <InlineMessage
            size="md"
            tone={said?.isWrong ? "error" : "info"}
            toneLabel={said?.isWrong ? labels.error : undefined}
            live="polite"
            className="empty:hidden"
          >
            {said?.text}
          </InlineMessage>
        </SettingsPanelBody>
        <SettingsPanelFooter
          note={
            <span className="flex min-w-0 flex-wrap gap-x-6 gap-y-1">
              <span className="wrap-anywhere min-w-0">
                {labels.mailGoesTo} {address}.{" "}
                <Link href={addressHref}>{labels.changeAddress}</Link>
              </span>
              <SettingsLastChange
                at={known.changedAt}
                by={isChanged ? labels.you : undefined}
                labels={{ changed: labels.changed, you: labels.you }}
                locale={locale}
                timeZone={timeZone}
              />
            </span>
          }
        />
      </SettingsPanel>
      {hasBrowser && (
        <BrowserPanel
          state={browserState}
          onAllowed={onBrowserAllowed}
          labels={labels}
          Heading={Heading}
        />
      )}
      <TimesPanel
        {...panel}
        times={known.times}
        onSave={others.saveTimes}
        onSaved={(times) => update(() => ({ times }))}
      />
    </div>
  );
}
