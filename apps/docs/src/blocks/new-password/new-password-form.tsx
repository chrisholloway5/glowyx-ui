"use client";

import { cn } from "cn";
import {
  AuthDescription,
  AuthHeader,
  AuthIdentity,
  AuthNotice,
  AuthResend,
  AuthTitle,
  Button,
  buttonVariants,
  Checkbox,
  Field,
  FieldDescription,
  FieldError,
  FieldItem,
  FieldLabel,
  Form,
  type FormResult,
  PasswordField,
  PasswordStrength,
  passwordRule,
  Spinner,
  safeUrl,
  secondsToWait,
  useFormSubmit,
  useGoneOn,
  useReturnPath,
  useReturns,
  useStepFocus,
  useWaitUntil,
} from "glowyx-ui";
import { UnlinkIcon } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { labels as ourLabels, strength as ourStrength } from "./new-password-data";
import { pretendToSave, sampleNote } from "./new-password-sample";

/** Why a link leads nowhere any more. */
export type DeadLink = "expired" | "used" | "replaced" | "unknown";

/** What your server knows of a link. Looking at it doesn't use it up. */
export type NewPasswordLink =
  | {
      ok: true;
      /** Whose password it is. */
      account: string;
      /** How many other devices are signed in. */
      devices?: number | undefined;
      /** The fewest characters, such as 8 for an account with a second step. */
      minLength?: number | undefined;
    }
  | { ok: false; dead: DeadLink };

export interface NewPasswordValues {
  /** As it was typed, spaces and all. */
  password: string;
  /** Whether every other session of the account ends. */
  signOutOthers: boolean;
  /** The secret from the link. `null` if your server has it already, such as in a cookie. */
  token: string | null;
}

/** What your server said. */
export type NewPasswordAnswer =
  | {
      ok: true;
      /** Where to go instead of the page that somebody wanted, such as to the second step. */
      data?: { href?: string | undefined } | undefined;
    }
  | {
      ok: false;
      /** The link has died since the page was opened. */
      dead?: DeadLink | undefined;
      /** What is wrong with the password, in words for people: it is the old one, or was in a leak. */
      errors?: { password?: string | undefined } | undefined;
      /** Words of your own, for what isn't about the password. */
      message?: string | undefined;
      /** After how many seconds it may be tried again. */
      retryAfter?: number | undefined;
    };

/** Asks your server. `signal` is aborted when nobody waits for the answer any more. */
export type NewPasswordAction = (
  values: NewPasswordValues,
  options: { signal: AbortSignal },
) => Promise<NewPasswordAnswer>;

export interface NewPasswordFormProps {
  title: ReactNode;
  description?: ReactNode;
  brand?: ReactNode;
  account: string;
  /** How many other devices are signed in. With `0` there is no tick, as for a first password. */
  devices?: number | undefined;
  onSave?: NewPasswordAction | undefined;
  /**
   * Asks your server about the link as the page opens, so that nobody thinks up a password for nothing.
   * Leave it out if your server has looked at it before it sent the page: it says `account`, or `dead`.
   */
  onCheckLink?:
    | ((token: string | null, options: { signal: AbortSignal }) => Promise<NewPasswordLink>)
    | undefined;
  /** Has a new link sent to the same inbox. Without it the button leads to `forgotHref`. */
  onNewLink?:
    | ((
        token: string | null,
        options: { signal: AbortSignal },
      ) => Promise<{ ok: boolean; message?: string | undefined; retryAfter?: number | undefined }>)
    | undefined;
  /** Why the link leads nowhere, if your server knows that before it sends the page. */
  dead?: DeadLink | undefined;
  forgotHref: string;
  /** The secret from the link, if you have it already. Default: the page's address. */
  token?: string | undefined;
  /** The name of the secret in the page's address, from where it is taken out at once. */
  tokenName: string;
  /** Takes people on, with a path of this site. Default: loads that page. */
  onDone?: ((path: string) => void) | undefined;
  /** The fewest characters of a password. Ask for the same on your server. */
  minLength: number;
  /** Where the form goes without a script. */
  action?: string | undefined;
  next?: string | null | undefined;
  home?: string | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  strength?: Partial<typeof ourStrength> | undefined;
  locale: string;
  titleId: string;
  headingLevel: 1 | 2 | 3 | 4 | 5;
}

const wide = "wrap-anywhere h-auto min-h-10 w-full whitespace-normal py-2 text-center";

/** Looks at the link, and shows the form or the way to a new link: the part that runs in the browser. */
export function NewPasswordForm({
  title,
  description,
  brand,
  account: ourAccount,
  devices: ourDevices,
  onSave,
  onCheckLink,
  onNewLink,
  dead: deadAtFirst,
  forgotHref,
  token: givenToken,
  tokenName,
  onDone,
  minLength: ourMinLength,
  action,
  next,
  home,
  labels: ownLabels,
  strength,
  locale,
  titleId,
  headingLevel,
}: NewPasswordFormProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { path, carry } = useReturnPath({ next, home });
  const Heading = `h${headingLevel}` as "h1";
  const [link, setLink] = useState<NewPasswordLink | null>(
    deadAtFirst ? { ok: false, dead: deadAtFirst } : null,
  );
  const dead = link?.ok === false ? link.dead : undefined;
  const step = dead ? "dead" : onCheckLink && !link ? "checking" : "ready";
  const heading = useStepFocus<HTMLHeadingElement>(step);
  const {
    account = ourAccount,
    devices = ourDevices,
    minLength = ourMinLength,
  }: Partial<Extract<NewPasswordLink, { ok: true }>> = link?.ok ? link : {};

  const check = useFormSubmit<string | null>(
    async (token, options): Promise<FormResult> => {
      const answer = await onCheckLink?.(token, options);
      if (answer && !options.signal.aborted) setLink(answer);
      return { ok: true };
    },
    { offlineMessage: labels.checkingFailed },
  );

  // Out of the address before anybody copies it, and before another script of the page sends it on.
  const token = useRef<string | null>(givenToken ?? null);
  const { submit: look } = check;
  /** Whether somebody has asked for another look: the button they pressed stays then. */
  const [again, setAgain] = useState(false);
  const [looksAtFirst] = useState(step === "checking");
  useEffect(() => {
    const url = new URL(window.location.href);
    const found = url.searchParams.get(tokenName);
    if (found !== null) {
      url.searchParams.delete(tokenName);
      window.history.replaceState(window.history.state, "", url);
    }
    token.current ??= found;
    if (looksAtFirst) look(token.current);
  }, [tokenName, look, looksAtFirst]);

  const [isSample, setIsSample] = useState(false);
  /** Whether the server has refused the password that is there: a list knows more than our bars. */
  const [refused, setRefused] = useState(false);
  const { submit, pending, errors, message, retryAt, done, reset } = useFormSubmit<
    NewPasswordValues,
    { href?: string | undefined }
  >(
    async (values, options): Promise<FormResult<{ href?: string | undefined }>> => {
      const answer = await (onSave ?? pretendToSave)(values, options);
      if (answer.ok) return answer;
      const { dead, errors, message, retryAfter } = answer;
      if (dead && !options.signal.aborted) setLink({ ok: false, dead });
      setRefused(Boolean(errors?.password));
      return {
        ok: false,
        errors: errors?.password ? { password: errors.password } : undefined,
        message,
        retryAfter: secondsToWait(retryAfter),
      };
    },
    {
      onDone: (data) => {
        if (!onSave) return setIsSample(true);
        // Your own server may lead elsewhere. A script is no place.
        const { href } = data ?? {};
        const to = (href && safeUrl(carry(href), { schemes: ["https", "http"] })?.href) || path;
        if (onDone) onDone(to);
        else window.location.assign(to);
      },
      offlineMessage: labels.offline,
      // The button stays busy while the next page loads.
      holdOnSuccess: onSave !== undefined,
    },
  );
  const { waiting, time } = useWaitUntil(retryAt, locale);
  useGoneOn(pending && !done, reset);

  // Back with the back button, the browser shows this page as it was left. A new field is empty.
  const visit = useReturns();

  // A field that somebody passes by is no mistake. It is one after a press on the button.
  const pressed = useRef(false);
  const isGoodEnough = (value: unknown) =>
    value
      ? passwordRule(2, {
          minLength,
          context: [account],
          messages: { length: labels.shortPassword, weak: () => labels.weakPassword },
        })(value)
      : pressed.current
        ? labels.noPassword
        : null;

  const problem = [message, waiting && labels.wait(time)].filter(Boolean).join(" ");
  const said = isSample ? sampleNote : !problem && retryAt !== null && !waiting ? labels.goOn : "";
  const head = (title: ReactNode, description: ReactNode) => (
    <AuthHeader>
      {brand}
      {step === "dead" && (
        <span
          aria-hidden="true"
          className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground"
        >
          <UnlinkIcon className="size-5" />
        </span>
      )}
      <AuthTitle ref={heading} tabIndex={-1} id={titleId} render={<Heading />}>
        {title}
      </AuthTitle>
      {description && <AuthDescription>{description}</AuthDescription>}
    </AuthHeader>
  );

  if (dead) {
    return (
      <>
        {head(labels.deadTitle, labels.dead[dead])}
        {onNewLink ? (
          <AuthResend
            locale={locale}
            variant="default"
            startWaiting={false}
            offlineMessage={labels.checkingFailed}
            send={async (signal) => {
              const answer = await onNewLink(token.current, { signal });
              const retryAfter = answer.ok ? answer.retryAfter : secondsToWait(answer.retryAfter);
              const message = answer.message ?? (retryAfter && labels.resend.tooMany);
              return { ...answer, retryAfter, message: message || undefined } as FormResult;
            }}
            labels={{ ...labels.resend, again: labels.newLink }}
          />
        ) : (
          <a href={carry(forgotHref)} className={cn(buttonVariants(), wide)}>
            {labels.askForLink}
          </a>
        )}
      </>
    );
  }
  if (step === "checking") {
    return (
      <>
        {head(labels.checkingTitle, labels.checking)}
        <div className="flex flex-col gap-3 noscript:hidden">
          {check.message || again ? (
            <Button
              loading={check.pending}
              onClick={() => {
                setAgain(true);
                look(token.current);
              }}
              className={wide}
            >
              {labels.checkAgain}
            </Button>
          ) : (
            <Spinner decorative size="md" className="text-muted-foreground" />
          )}
          <AuthNotice toneLabel={labels.error}>{check.message}</AuthNotice>
        </div>
        <p className="hidden text-muted-foreground text-sm noscript:block">{labels.noScript}</p>
      </>
    );
  }
  return (
    <>
      {head(title, description)}
      <Form
        aria-label={labels.form}
        // A press before the script is there never puts a password into the address.
        method="post"
        action={action}
        errors={errors}
        validationMode="onBlur"
        onSubmitCapture={() => {
          pressed.current = true;
        }}
        onChange={() => {
          // What is typed after the press is about another password.
          if (pending && !done) reset();
          setIsSample(false);
        }}
        onFormSubmit={(_, { event }) => {
          if (waiting) return;
          // From the page itself: a password manager may have filled it in before the script was there.
          const typed = new FormData(event.target as HTMLFormElement);
          submit({
            password: String(typed.get("password") ?? ""),
            signOutOthers: devices === 0 || typed.has("signOutOthers"),
            token: token.current,
          });
        }}
        className={`gap-5 ${action === undefined ? "noscript:hidden" : ""}`}
      >
        {givenToken !== undefined && <input type="hidden" name={tokenName} value={givenToken} />}
        {/* Its field tells password managers which entry to change, or they save a second one. */}
        <AuthIdentity value={account} />
        <Field key={visit} name="password" validate={isGoodEnough}>
          <FieldLabel>{labels.password}</FieldLabel>
          <PasswordField
            aria-required
            autoComplete="new-password"
            passwordRules={`minlength: ${minLength};`}
            onValueChange={() => setRefused(false)}
            labels={{
              show: labels.showPassword,
              hide: labels.hidePassword,
              shown: labels.passwordShown,
              hidden: labels.passwordHidden,
              capsLock: labels.capsLock,
            }}
          />
          <FieldError />
          {!refused && (
            <PasswordStrength
              minLength={minLength}
              context={[account]}
              rulesLayout="none"
              labels={{ ...ourStrength, ...strength, hint: labels.hint(minLength) }}
              // Room for two lines from the start, so that the button stays where it is.
              className="[&_[data-slot=password-strength-advice]]:min-h-[2lh]"
            />
          )}
        </Field>
        {devices !== 0 && (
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
        <div className="flex flex-col gap-3">
          <Button
            type="submit"
            loading={pending}
            disabled={waiting}
            focusableWhenDisabled
            className={wide}
          >
            {labels.submit}
          </Button>
          {/* Below the button, so that nothing slides under a finger that presses again. */}
          <AuthNotice
            tone={problem ? "error" : "info"}
            toneLabel={problem ? labels.error : undefined}
          >
            {problem || said}
          </AuthNotice>
        </div>
      </Form>
      {action === undefined && (
        <p className="hidden text-muted-foreground text-sm noscript:block">{labels.noScript}</p>
      )}
    </>
  );
}
