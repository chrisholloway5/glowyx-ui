"use client";

import {
  Button,
  buttonVariants,
  type FormResult,
  InlineMessage,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelFooter,
  SettingsPanelHeader,
  SettingsPanelTitle,
  useFormSubmit,
} from "glowyx-ui";
import { CheckIcon } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { labels as ourLabels, RowName, SecurityEvent } from "./settings-security-data";
import { When } from "./settings-security-when";

type Labels = typeof ourLabels;
const breaks = "wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal";

interface OddProps {
  event: SecurityEvent;
  /** Whether it has come while the page was open. */
  isNew: boolean;
  onThatWasMe: (options: { signal: AbortSignal }) => Promise<FormResult<never>>;
  onSignOutOthers: (options: {
    signal: AbortSignal;
  }) => Promise<FormResult<{ signedOut?: number }>>;
  /** Called once it is settled. */
  onSettled: (said: string) => void;
  hrefs: Record<RowName, string>;
  /** How many other devices are signed in. */
  others: number;
  /** Whether each action reaches a server, and isn't the sample's. */
  remembers: boolean;
  signsOut: boolean;
  labels: Labels;
  Heading: "h2";
  locale: string;
  timeZone: string | undefined;
}

/** Asks whose it was. "No" leads through three steps, and the first one signs everybody else out. */
export function Odd({
  event,
  isNew,
  onThatWasMe,
  onSignOutOthers,
  onSettled,
  hrefs,
  others,
  remembers,
  signsOut,
  labels,
  Heading,
  locale,
  timeZone,
}: OddProps) {
  const [isSecuring, setIsSecuring] = useState(false);
  const [signedOut, setSignedOut] = useState("");
  const first = useRef<HTMLButtonElement>(null);
  const second = useRef<HTMLAnchorElement>(null);
  const yes = useFormSubmit<null, never>((_, options) => onThatWasMe(options), {
    offlineMessage: labels.offline,
    onDone: () => onSettled(remembers ? labels.oddThanks : labels.sample),
  });
  const out = useFormSubmit<null, { signedOut?: number }>(
    (_, options) => onSignOutOthers(options),
    {
      offlineMessage: labels.offline,
      onDone: (data) =>
        setSignedOut(signsOut ? labels.signedOut(data?.signedOut ?? others) : labels.sample),
    },
  );
  useEffect(() => {
    if (isSecuring) first.current?.focus();
  }, [isSecuring]);
  useEffect(() => {
    if (signedOut) second.current?.focus();
  }, [signedOut]);

  return (
    <SettingsPanel className="border-warning/60">
      <SettingsPanelHeader>
        <SettingsPanelTitle render={<Heading />}>
          {isSecuring ? labels.secure : labels.odd}
        </SettingsPanelTitle>
        <SettingsPanelDescription
          render={<div role={isNew && !isSecuring ? "alert" : undefined} />}
        >
          {isSecuring ? (
            labels.secureText
          ) : (
            <>
              <span className="font-medium text-foreground">{event.text}</span>
              {event.place && `, ${labels.near(event.place)}`}
              <br />
              <When at={event.at} locale={locale} timeZone={timeZone} />
            </>
          )}
        </SettingsPanelDescription>
      </SettingsPanelHeader>
      {isSecuring ? (
        <>
          <SettingsPanelBody>
            <ol className="flex min-w-0 flex-col gap-5">
              <Step number={1} isDone={signsOut && signedOut !== ""}>
                {signedOut ? (
                  <span role="status" className="text-sm">
                    {signedOut}
                  </span>
                ) : (
                  <Button
                    ref={first}
                    variant="destructive"
                    size="sm"
                    loading={out.pending}
                    onClick={() => out.submit(null)}
                    className={breaks}
                  >
                    {labels.signOutOthers}
                  </Button>
                )}
                <InlineMessage
                  size="md"
                  tone="error"
                  toneLabel={labels.error}
                  live="assertive"
                  className="empty:hidden"
                >
                  {out.message}
                </InlineMessage>
              </Step>
              <Step number={2} text={labels.newPasswordText}>
                <a
                  ref={second}
                  href={hrefs.password}
                  className={`${buttonVariants({ variant: "outline", size: "sm" })} ${breaks}`}
                >
                  {labels.newPassword}
                </a>
              </Step>
              <Step number={3} text={labels.checkProvidersText}>
                <a
                  href={hrefs.providers}
                  className={`${buttonVariants({ variant: "outline", size: "sm" })} ${breaks}`}
                >
                  {labels.checkProviders}
                </a>
              </Step>
            </ol>
          </SettingsPanelBody>
          <SettingsPanelFooter>
            <Button
              variant="ghost"
              size="sm"
              disabled={!signedOut}
              focusableWhenDisabled
              onClick={() => onSettled("")}
              className={breaks}
            >
              {labels.secured}
            </Button>
          </SettingsPanelFooter>
        </>
      ) : (
        <SettingsPanelBody>
          <div className="flex min-w-0 flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              loading={yes.pending}
              onClick={() => yes.submit(null)}
              className={breaks}
            >
              {labels.oddYes}
            </Button>
            <Button size="sm" onClick={() => setIsSecuring(true)} className={breaks}>
              {labels.oddNo}
            </Button>
          </div>
          <InlineMessage
            size="md"
            tone="error"
            toneLabel={labels.error}
            live="assertive"
            className="empty:hidden"
          >
            {yes.message}
          </InlineMessage>
        </SettingsPanelBody>
      )}
    </SettingsPanel>
  );
}

interface StepProps {
  number: number;
  isDone?: boolean;
  text?: string;
  children: ReactNode;
}

function Step({ number, isDone, text, children }: StepProps) {
  return (
    <li className="flex min-w-0 items-start gap-3">
      <span
        aria-hidden="true"
        className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border font-medium text-sm ${isDone ? "border-transparent bg-success text-success-foreground" : "border-border"}`}
      >
        {isDone ? <CheckIcon className="size-4" /> : number}
      </span>
      <div className="flex min-w-0 flex-col items-start gap-1.5 *:max-w-full">
        {children}
        {text && <p className="text-muted-foreground text-sm">{text}</p>}
      </div>
    </li>
  );
}
