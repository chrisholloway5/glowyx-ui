"use client";

import { cn } from "cn";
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
  secondsToWait,
  useFormSubmit,
} from "glowyx-ui";
import { CheckIcon } from "lucide-react";
import { type ReactNode, type RefObject, useEffect, useRef, useState } from "react";
import type { labels as ourLabels, RowName, SecurityEvent } from "./settings-security-data";
import { When } from "./settings-security-when";

type Labels = typeof ourLabels;
const breaks = "wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal";

/** A refusal always in words. Only what came with none at all counts as no answer. */
const inWords = <Data,>(answer: FormResult<Data>, labels: Labels): FormResult<Data> => {
  if (answer.ok) return answer;
  const { message, errors, retryAfter } = answer;
  const isLimit = secondsToWait(retryAfter) !== undefined;
  const said = message || Object.values(errors ?? {})[0] || (isLimit ? labels.wait : undefined);
  return { ...answer, errors: undefined, message: said };
};

interface OddProps {
  event: SecurityEvent;
  /** Its title, for the focus. */
  title: RefObject<HTMLHeadingElement>;
  /** Whether it has come while the page was open. */
  isNew: boolean;
  /** Whether somebody has said that it wasn't them, and is at the three steps. */
  isSecuring: boolean;
  /** Called as soon as somebody says whose it was: `true` for the three steps. */
  onAnswer: (isSecuring: boolean) => void;
  onThatWasMe: (options: { signal: AbortSignal }) => Promise<FormResult<never>>;
  onSignOutOthers: (options: {
    signal: AbortSignal;
  }) => Promise<FormResult<{ signedOut?: number }>>;
  /** Called once the others are signed out. */
  onSignedOut: () => void;
  /** Called once it is settled. */
  onSettled: (said: string) => void;
  hrefs: Record<RowName, string>;
  /** Whether other services can sign somebody in: the third step is about those. */
  hasProviders: boolean;
  /** Whether each action reaches a server, and isn't the sample's. */
  remembers: boolean;
  signsOut: boolean;
  labels: Labels;
  Heading: "h2";
  locale: string;
  timeZone: string | undefined;
}

/** Asks whose it was. "No" leads through the steps, and the first one signs everybody else out. */
export function Odd({
  event,
  title,
  isNew,
  isSecuring,
  onAnswer,
  onThatWasMe,
  onSignOutOthers,
  onSignedOut,
  onSettled,
  hrefs,
  hasProviders,
  remembers,
  signsOut,
  labels,
  Heading,
  locale,
  timeZone,
}: OddProps) {
  const [signedOut, setSignedOut] = useState("");
  const first = useRef<HTMLButtonElement>(null);
  const second = useRef<HTMLAnchorElement>(null);
  const yes = useFormSubmit<null, never>(
    async (_, options) => inWords(await onThatWasMe(options), labels),
    {
      offlineMessage: labels.offline,
      onDone: () => onSettled(remembers ? labels.oddThanks : labels.sample),
    },
  );
  const out = useFormSubmit<null, { signedOut?: number }>(
    async (_, options) => inWords(await onSignOutOthers(options), labels),
    {
      offlineMessage: labels.offline,
      onDone: (data) => {
        setSignedOut(signsOut ? labels.signedOut(data?.signedOut ?? null) : labels.sample);
        onSignedOut();
      },
    },
  );
  useEffect(() => {
    if (isSecuring) first.current?.focus();
  }, [isSecuring]);
  useEffect(() => {
    if (!signedOut || !second.current) return;
    const { activeElement, body } = second.current.ownerDocument;
    // Unless somebody has gone on by themselves while the answer was on its way.
    if (!activeElement || activeElement === body) second.current.focus();
  }, [signedOut]);

  return (
    <SettingsPanel className="border-warning/60">
      <SettingsPanelHeader>
        <SettingsPanelTitle render={<Heading />} ref={title} tabIndex={-1}>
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
                <InlineMessage size="md" tone="error" toneLabel={labels.error} live="assertive">
                  {out.message}
                </InlineMessage>
              </Step>
              <Step number={2} text={labels.newPasswordText}>
                <a
                  ref={second}
                  href={hrefs.password}
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }), breaks)}
                >
                  {labels.newPassword}
                </a>
              </Step>
              {hasProviders && (
                <Step number={3} text={labels.checkProvidersText}>
                  <a
                    href={hrefs.providers}
                    className={cn(buttonVariants({ variant: "outline", size: "sm" }), breaks)}
                  >
                    {labels.checkProviders}
                  </a>
                </Step>
              )}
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
              onClick={() => {
                onAnswer(false);
                yes.submit(null);
              }}
              className={breaks}
            >
              {labels.oddYes}
            </Button>
            <Button
              size="sm"
              onClick={() => {
                // After a slip: what comes of the "yes" mustn't take the steps away.
                yes.reset();
                onAnswer(true);
              }}
              className={breaks}
            >
              {labels.oddNo}
            </Button>
          </div>
          <InlineMessage size="md" tone="error" toneLabel={labels.error} live="assertive">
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
