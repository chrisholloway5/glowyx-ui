"use client";

import { cn } from "cn";
import {
  Button,
  Checkbox,
  Field,
  FieldDescription,
  FieldError,
  FieldItem,
  FieldLabel,
  Form,
  type FormResult,
  InlineMessage,
  PasswordField,
  PasswordStrength,
  passwordRule,
  SettingsLastChange,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelFooter,
  SettingsPanelHeader,
  SettingsPanelLock,
  type SettingsPanelProps,
  SettingsPanelTitle,
  secondsToWait,
  useFormSubmit,
  useReturns,
  useWaitUntil,
} from "glowyx-ui";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import {
  account as ourAccount,
  changedAt as ourChangedAt,
  devices as ourDevices,
  labels as ourLabels,
  locale as ourLocale,
  strength as ourStrength,
  timeZone as ourTimeZone,
} from "./settings-password-data";
import { pretendToSave, pretendToSend } from "./settings-password-sample";

const saidNow = (text: string) => ({ text, at: Date.now() });

/** A limit counts as one also when the server doesn't say how long it lasts. */
const heard = <Said extends FormResult<{ signedOut?: number }> | undefined>(said: Said) =>
  said && !said.ok ? { ...said, retryAfter: secondsToWait(said.retryAfter) } : said;

export interface PasswordChange {
  /** `null` for a first password. */
  current: string | null;
  /** As it was typed, spaces and all. */
  password: string;
  signOutOthers: boolean;
}

export interface SettingsPasswordProps extends Omit<SettingsPanelProps, "children" | "title"> {
  title?: ReactNode;
  description?: ReactNode;
  /** The address or the name that somebody signs in with. */
  account?: string;
  /** Whether there is a password. Without one the present one isn't asked for. */
  hasPassword?: boolean;
  /** What somebody without a password signs in with, such as "Northpass". */
  provider?: string;
  changedAt?: string | null;
  /** How many other devices are signed in. With `0` there is no tick, nor for a first password. */
  devices?: number;
  /**
   * Changes it. `{ ok: true, data: { signedOut: 3 } }` says how many devices it has signed out. A wrong
   * present one is `{ ok: false, errors: { current: "…" } }`, and one that was in a leak `errors.password`.
   */
  onSave?: (
    change: PasswordChange,
    options: { signal: AbortSignal },
    // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
  ) => Promise<FormResult<{ signedOut?: number }> | void>;
  /** Sends the link for people who have forgotten it. Nobody is signed out by that. */
  // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
  onForgot?: (options: { signal: AbortSignal }) => Promise<FormResult<never> | void>;
  /** Why nobody can have a password of their own here, such as that the company signs people in. */
  locked?: { reason: ReactNode; action?: ReactNode } | null;
  /** The fewest characters. Ask for the same on your server. */
  minLength?: number;
  /** The level of the title. */
  headingLevel?: 2 | 3 | 4;
  labels?: Partial<typeof ourLabels>;
  strength?: Partial<typeof ourStrength>;
  locale?: string;
  timeZone?: string;
}

/** Changes the password, or adds a first one for people who came through a provider. */
export function SettingsPassword({
  account = ourAccount,
  hasPassword = true,
  provider,
  changedAt = ourChangedAt,
  devices = ourDevices,
  onSave,
  onForgot,
  locked = null,
  minLength = 15,
  headingLevel = 2,
  labels: ownLabels,
  strength,
  locale = ourLocale,
  timeZone = ourTimeZone,
  title,
  description,
  // Settings Shell leads here by it.
  id = "password",
  className,
  ...props
}: SettingsPasswordProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const Heading = `h${headingLevel}` as "h2";
  const isSample = onSave === undefined;
  const formId = useId();
  const form = useRef<HTMLFormElement>(null);
  const line = useRef<HTMLParagraphElement>(null);

  /** What was done, in place of the form: a filled one looks as if nothing had happened. */
  const [done, setDone] = useState<{ text: string; at: number } | null>(null);
  const [isAgain, setIsAgain] = useState(false);
  // What was added here is there, also before the page hears of it.
  const [last, setLast] = useState<{ of: boolean; has: boolean }>();
  const has = last?.of === hasPassword ? last.has : hasPassword;
  useEffect(() => {
    if (!done || !line.current) return;
    const { activeElement, body } = line.current.ownerDocument;
    // Unless somebody has gone on to something else while the answer was on its way.
    if (!activeElement || activeElement === body) line.current.focus();
  }, [done]);
  useEffect(() => {
    if (isAgain) form.current?.querySelector<HTMLElement>("input:not([hidden])")?.focus();
  }, [isAgain]);

  const { submit, pending, errors, message, retryAt } = useFormSubmit<
    PasswordChange,
    { signedOut?: number }
  >(
    async (change, options) =>
      heard((await (onSave ?? pretendToSave)(change, options)) ?? undefined),
    {
      offlineMessage: labels.offline,
      onDone: (data, change) => {
        // How many there were is for the server to say: more may have come since the page was made.
        const signedOut = data?.signedOut ?? (change.signOutOthers ? null : 0);
        const text = change.current === null ? labels.doneFirst : labels.done(signedOut);
        setDone(saidNow(isSample ? labels.sample : text));
        setIsAgain(false);
        if (!isSample) setLast({ of: hasPassword, has: true });
      },
    },
  );
  // By the clock on their own wall, whatever `timeZone` the page writes its dates in.
  const { waiting: isWaiting, time } = useWaitUntil(retryAt, locale);

  const [sent, setSent] = useState("");
  const forgot = useFormSubmit<null, never>(
    async (_, options) => heard((await (onForgot ?? pretendToSend)(options)) ?? undefined),
    {
      offlineMessage: labels.offline,
      onDone: () => setSent(onForgot ? labels.forgotSent(account) : labels.sample),
    },
  );
  const again = useWaitUntil(forgot.retryAt, locale);
  const noLink = forgot.message ?? (again.waiting ? labels.wait(again.time) : null);

  // Back with the back button, the browser shows the page as it was left, and the next person at this
  // computer would find both passwords in it.
  const visit = useReturns();

  // A field that somebody passes by is no mistake. It is one after a press on the button.
  const pressed = useRef(false);
  const eye = {
    show: labels.showPassword,
    hide: labels.hidePassword,
    shown: labels.passwordShown,
    hidden: labels.passwordHidden,
    capsLock: labels.capsLock,
  };
  const problem = message ?? (isWaiting ? labels.wait(time) : null);
  const isOpen = !locked && !done;
  const at = done && !isSample ? done.at : changedAt;

  return (
    <SettingsPanel
      {...props}
      id={id}
      className={cn("wrap-break-word mx-auto max-w-3xl", className)}
    >
      <SettingsPanelHeader>
        <SettingsPanelTitle render={<Heading />}>
          {title ?? (has ? labels.title : labels.firstTitle)}
        </SettingsPanelTitle>
        {description !== null && (
          <SettingsPanelDescription>
            {description ?? (has ? labels.text : labels.firstText(provider))}
          </SettingsPanelDescription>
        )}
      </SettingsPanelHeader>
      {locked && <SettingsPanelLock {...locked} />}
      {done && (
        <SettingsPanelBody>
          <p
            ref={line}
            tabIndex={-1}
            className="rounded-md text-sm focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-4 focus-visible:outline-solid"
          >
            <InlineMessage size="md" tone={isSample ? "info" : "success"}>
              {done.text}
            </InlineMessage>
          </p>
        </SettingsPanelBody>
      )}
      {isOpen && (
        <SettingsPanelBody>
          <Form
            key={visit}
            ref={form}
            id={formId}
            aria-label={has ? labels.title : labels.firstTitle}
            // A press before the script is there never puts a password into the address.
            method="post"
            errors={errors}
            onSubmitCapture={() => {
              pressed.current = true;
            }}
            onFormSubmit={(_, { event }) => {
              if (isWaiting) return;
              // From the page itself: a password manager may have filled it in before the script was there.
              const typed = new FormData(event.target as HTMLFormElement);
              submit({
                current: has ? String(typed.get("current") ?? "") : null,
                password: String(typed.get("password") ?? ""),
                signOutOthers: typed.has("signOutOthers"),
              });
            }}
            className="max-w-md gap-5"
          >
            {/* It tells password managers which entry to change, or they save a second one. */}
            <input
              type="text"
              name="username"
              autoComplete="username"
              value={account}
              readOnly
              hidden
            />
            {has && (
              <Field name="current" validate={(value) => (value ? null : labels.noCurrent)}>
                <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <FieldLabel className="wrap-anywhere min-w-0">{labels.current}</FieldLabel>
                  <Button
                    variant="link"
                    size="sm"
                    loading={forgot.pending}
                    onClick={() => {
                      setSent("");
                      forgot.submit(null);
                    }}
                    className="wrap-anywhere h-auto min-h-6 max-w-full whitespace-normal p-0"
                  >
                    {labels.forgot}
                  </Button>
                </div>
                <PasswordField
                  aria-required
                  autoComplete="current-password"
                  readOnly={pending}
                  labels={eye}
                />
                <FieldError />
                <InlineMessage
                  tone={noLink ? "error" : "info"}
                  toneLabel={noLink ? labels.error : undefined}
                  live="polite"
                >
                  {noLink ?? sent}
                </InlineMessage>
              </Field>
            )}
            <Field
              name="password"
              validationMode="onBlur"
              validate={(value, values) => {
                if (!value) return pressed.current ? labels.noPassword : null;
                if (has && value === values.current) return labels.samePassword;
                return passwordRule(2, {
                  minLength,
                  context: [account],
                  messages: { length: labels.shortPassword, weak: () => labels.weakPassword },
                })(value);
              }}
            >
              <FieldLabel>{labels.password}</FieldLabel>
              <PasswordField
                aria-required
                autoComplete="new-password"
                passwordRules={`minlength: ${minLength};`}
                // What is typed after the press wouldn't be the password that was sent.
                readOnly={pending}
                labels={eye}
              />
              <FieldError />
              <PasswordStrength
                minLength={minLength}
                context={[account]}
                rulesLayout="none"
                labels={{ ...ourStrength, ...strength, hint: labels.hint(minLength) }}
                // Room for two lines from the start, so that what follows stays where it is.
                className="[&_[data-slot=password-strength-advice]]:min-h-[2lh]"
              />
            </Field>
            {has && devices > 0 && (
              <Field name="signOutOthers">
                <FieldItem>
                  <FieldLabel>
                    <Checkbox defaultChecked />
                    <span className="wrap-anywhere min-w-0">{labels.signOut}</span>
                  </FieldLabel>
                  <FieldDescription>{labels.signOutWhy(devices)}</FieldDescription>
                </FieldItem>
              </Field>
            )}
            <InlineMessage size="md" tone="error" toneLabel={labels.error} live="assertive">
              {problem}
            </InlineMessage>
          </Form>
        </SettingsPanelBody>
      )}
      <SettingsPanelFooter
        note={
          at &&
          has &&
          !locked && (
            <SettingsLastChange
              at={at}
              labels={{ changed: labels.changed }}
              locale={locale}
              timeZone={timeZone}
            />
          )
        }
      >
        {isOpen && (
          <Button
            type="submit"
            form={formId}
            size="sm"
            loading={pending}
            disabled={isWaiting}
            focusableWhenDisabled
            className="wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal"
          >
            {has ? labels.submit : labels.submitFirst}
          </Button>
        )}
        {done && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              pressed.current = false;
              setSent("");
              setDone(null);
              setIsAgain(true);
            }}
            className="wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal"
          >
            {labels.again}
          </Button>
        )}
      </SettingsPanelFooter>
    </SettingsPanel>
  );
}
