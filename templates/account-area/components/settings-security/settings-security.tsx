"use client";

import { cn } from "cn";
import {
  buttonVariants,
  type FormResult,
  InlineMessage,
  Link,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelFooter,
  SettingsPanelHeader,
  SettingsPanelTitle,
} from "glowyx-ui";
import {
  CableIcon,
  FingerprintIcon,
  KeyRoundIcon,
  LifeBuoyIcon,
  LockIcon,
  MonitorSmartphoneIcon,
  ShieldCheckIcon,
  ShieldPlusIcon,
  SmartphoneIcon,
} from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { adviceFor } from "./settings-security-advice";
import {
  events as ourEvents,
  historyHref as ourHistoryHref,
  hrefs as ourHrefs,
  labels as ourLabels,
  locale as ourLocale,
  protection as ourProtection,
  timeZone as ourTimeZone,
  type Protection,
  type RowName,
  type SecurityEvent,
} from "./settings-security-data";
import { Odd } from "./settings-security-odd";
import { pretendToRemember, pretendToSignOut } from "./settings-security-sample";
import { When } from "./settings-security-when";

interface Options {
  /** Aborted once nobody waits for the answer. */
  signal: AbortSignal;
}
/** What your server said. Nothing in return counts as a success. */
// biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
type Answer<Data = never> = Promise<FormResult<Data> | void>;

export interface SettingsSecurityProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  protection?: Protection;
  /** What happened lately, the newest first. The first odd one is asked about on top. */
  events?: readonly SecurityEvent[];
  /** Where each thing is changed. */
  hrefs?: Partial<Record<RowName, string>>;
  historyHref?: string | null;
  /** The rows that the company looks after. */
  managed?: { by: string; rows: readonly RowName[] } | null;
  /** Remembers that an odd event was the person's own. */
  onThatWasMe?: (id: string, options: Options) => Answer;
  /**
   * Signs out everything but this device: the first step for somebody who says that it wasn't them.
   * `oddEvent` is the id of what wasn't.
   */
  onSignOutOthers?: (options: Options & { oddEvent: string }) => Answer<{ signedOut?: number }>;
  /** The level of the titles. */
  headingLevel?: 2 | 3 | 4;
  labels?: Partial<typeof ourLabels>;
  locale?: string;
  /** Whose clock the times go by. */
  timeZone?: string;
}

const icons: Record<RowName, ReactNode> = {
  password: <KeyRoundIcon />,
  passkeys: <FingerprintIcon />,
  secondStep: <SmartphoneIcon />,
  recoveryCodes: <LifeBuoyIcon />,
  devices: <MonitorSmartphoneIcon />,
  providers: <CableIcon />,
};

/** What protects an account at a glance, the next thing to do about it, and what happened lately. */
export function SettingsSecurity({
  protection = ourProtection,
  events = ourEvents,
  hrefs: ownHrefs,
  historyHref = ourHistoryHref,
  managed = null,
  onThatWasMe,
  onSignOutOthers,
  headingLevel = 2,
  labels: ownLabels,
  locale = ourLocale,
  timeZone = ourTimeZone,
  className,
  ...props
}: SettingsSecurityProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const hrefs = { ...ourHrefs, ...ownHrefs };
  const Heading = `h${headingLevel}` as "h2";
  /** The title on top, of whatever stands there. */
  const top = useRef<HTMLHeadingElement>(null) as RefObject<HTMLHeadingElement>;

  const [settled, setSettled] = useState<{ ids: readonly string[]; said: string }>();
  /**
   * The one that somebody has begun to answer. It stays until that is done, or all three steps are,
   * whatever the page says of it by then.
   */
  const [begun, setBegun] = useState<{ event: SecurityEvent; isSecuring: boolean }>();
  const odd = begun?.event ?? events.find(({ id, isOdd }) => isOdd && !settled?.ids.includes(id));
  const [atFirst] = useState(() => new Set(events.map(({ id }) => id)));
  // To the next question if there is one. Unless somebody has gone on to something else by then.
  useEffect(() => {
    if (!settled || !top.current) return;
    const { activeElement, body } = top.current.ownerDocument;
    if (!activeElement || activeElement === body) top.current.focus();
  }, [settled]);

  const { password, passkeys, secondStep, recoveryCodes, providers } = protection;
  /** How many there were when the others were signed out here. It counts until the page has another number. */
  const [before, setBefore] = useState<number>();
  const devices = before === protection.devices ? 1 : protection.devices;
  const isManaged = (row: RowName) => managed?.rows.includes(row) ?? false;
  const found = adviceFor(protection);
  // One thing at a time, and nothing that somebody can't do.
  const advice = odd || !found || isManaged(found) ? null : found;
  // Something is missing, and the company decides on it: that isn't "well protected".
  const isHeld = found !== null && advice === null;
  const changedAt = password?.changedAt;
  const [ahead = "", behind = ""] = labels.passwordChanged("\0").split("\0");

  const rows: { row: RowName; has: boolean; says: ReactNode }[] = [
    {
      row: "password",
      has: password !== null,
      says: changedAt ? (
        <>
          {ahead}
          <When at={changedAt} locale={locale} timeZone={timeZone} />
          {behind}
        </>
      ) : password ? (
        labels.passwordThere
      ) : (
        labels.noPassword
      ),
    },
  ];
  if (passkeys !== null) {
    rows.push({
      row: "passkeys",
      has: passkeys > 0,
      says: passkeys > 0 ? labels.passkeyCount(passkeys) : labels.noPasskeys,
    });
  }
  rows.push({
    row: "secondStep",
    has: secondStep !== null,
    says: secondStep ?? labels.noSecondStep,
  });
  // They get somebody in without the second step, so there is no use for them without one.
  if (secondStep) {
    rows.push({
      row: "recoveryCodes",
      has: recoveryCodes !== null,
      says: recoveryCodes === null ? labels.noCodes : labels.codesLeft(recoveryCodes),
    });
  }
  rows.push({ row: "devices", has: true, says: labels.deviceCount(devices) });
  if (providers !== null) {
    rows.push({
      row: "providers",
      has: providers.length > 0,
      says: providers.length > 0 ? providers.join(", ") : labels.noProviders,
    });
  }
  const actionOf = (row: RowName, has: boolean) =>
    has || row === "devices" ? labels.action[row] : labels.addAction[row];

  return (
    <div
      {...props}
      className={cn(
        "wrap-break-word mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-6 text-foreground",
        className,
      )}
    >
      {odd && (
        <Odd
          key={odd.id}
          event={odd}
          title={top}
          isNew={!atFirst.has(odd.id)}
          isSecuring={begun?.isSecuring ?? false}
          onAnswer={(isSecuring) => setBegun({ event: odd, isSecuring })}
          onThatWasMe={async (options) =>
            (await (onThatWasMe ?? pretendToRemember)(odd.id, options)) ?? { ok: true }
          }
          onSignOutOthers={async (options) =>
            (onSignOutOthers
              ? await onSignOutOthers({ ...options, oddEvent: odd.id })
              : await pretendToSignOut()) ?? { ok: true }
          }
          onSignedOut={() => {
            if (onSignOutOthers) setBefore(protection.devices);
          }}
          onSettled={(said) => {
            setSettled((last) => ({ ids: [...(last?.ids ?? []), odd.id], said }));
            setBegun(undefined);
          }}
          remembers={onThatWasMe !== undefined}
          signsOut={onSignOutOthers !== undefined}
          hasProviders={providers !== null}
          {...{ hrefs, labels, Heading, locale, timeZone }}
        />
      )}
      {!odd && (
        <SettingsPanel>
          <SettingsPanelBody>
            <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-4">
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-11 shrink-0 items-center justify-center rounded-full [&>svg]:size-6",
                  advice
                    ? "bg-primary/10 text-primary"
                    : isHeld
                      ? "bg-muted text-muted-foreground"
                      : "bg-success/15 text-success",
                )}
              >
                {advice ? <ShieldPlusIcon /> : isHeld ? <LockIcon /> : <ShieldCheckIcon />}
              </span>
              <div className="flex min-w-0 max-w-full flex-[1_1_14rem] flex-col gap-1">
                <SettingsPanelTitle render={<Heading />} ref={top} tabIndex={-1}>
                  {advice ? labels.advice : isHeld ? labels.held : labels.well}
                </SettingsPanelTitle>
                <SettingsPanelDescription>
                  {advice === "secondStep"
                    ? labels.adviceText.secondStep
                    : advice
                      ? labels.adviceText.recoveryCodes(recoveryCodes ?? 0)
                      : isHeld && managed
                        ? labels.heldText(managed.by)
                        : labels.wellText}
                </SettingsPanelDescription>
              </div>
              {advice && (
                <a href={hrefs[advice]} className={cn(buttonVariants({ size: "sm" }), breaks)}>
                  {labels.adviceAction[advice]}
                </a>
              )}
            </div>
            <InlineMessage size="md" tone={onThatWasMe ? "success" : "info"} live="polite">
              {settled?.said}
            </InlineMessage>
          </SettingsPanelBody>
        </SettingsPanel>
      )}
      <SettingsPanel>
        <SettingsPanelHeader>
          <SettingsPanelTitle render={<Heading />}>{labels.rows}</SettingsPanelTitle>
        </SettingsPanelHeader>
        <SettingsPanelBody>
          <ul className="@container/rows flex min-w-0 flex-col divide-y divide-border">
            {rows.map(({ row, has, says }) => (
              <li
                key={row}
                // Settings Shell leads to the second step by it. The others have panels of their own.
                id={row === "secondStep" ? "second-step" : undefined}
                // With large text on a phone the words go below the icon.
                className="flex min-w-0 flex-wrap items-start gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0 @md/rows:items-center"
              >
                <span
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground [&>svg]:size-5"
                >
                  {icons[row]}
                </span>
                <div className="flex min-w-0 max-w-full flex-[1_1_9rem] flex-col items-start gap-3 @md/rows:flex-row @md/rows:items-center">
                  <div className="min-w-0 max-w-full text-sm @md/rows:flex-1">
                    <p className="font-medium">{labels[row]}</p>
                    <p className="text-muted-foreground">{says}</p>
                  </div>
                  {managed && isManaged(row) ? (
                    <InlineMessage icon={<LockIcon />} className="text-muted-foreground">
                      {labels.managed(managed.by)}
                    </InlineMessage>
                  ) : (
                    <a
                      href={hrefs[row]}
                      className={cn(buttonVariants({ variant: "outline", size: "sm" }), breaks)}
                    >
                      {actionOf(row, has)}
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </SettingsPanelBody>
      </SettingsPanel>
      <SettingsPanel>
        <SettingsPanelHeader>
          <SettingsPanelTitle render={<Heading />}>{labels.events}</SettingsPanelTitle>
          <SettingsPanelDescription>{labels.eventsText}</SettingsPanelDescription>
        </SettingsPanelHeader>
        <SettingsPanelBody>
          {events.length > 0 ? (
            <ul className="flex min-w-0 flex-col gap-4 text-sm">
              {events.slice(0, 5).map(({ id, text, place, at }) => (
                <li
                  key={id}
                  className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5"
                >
                  <p className="min-w-0 max-w-full flex-[1_1_14rem]">
                    <span className="font-medium">{text}</span>
                    {place && <span className="text-muted-foreground">, {labels.near(place)}</span>}
                  </p>
                  <p className="text-muted-foreground tabular-nums">
                    <When at={at} locale={locale} timeZone={timeZone} />
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-sm">{labels.noEvents}</p>
          )}
        </SettingsPanelBody>
        {historyHref && events.length > 0 && (
          <SettingsPanelFooter note={<Link href={historyHref}>{labels.history}</Link>} />
        )}
      </SettingsPanel>
    </div>
  );
}

const breaks = "wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal";
