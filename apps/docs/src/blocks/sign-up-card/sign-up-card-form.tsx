"use client";

import {
  AuthDivider,
  AuthIdentity,
  AuthNotice,
  type AuthProviderOption,
  AuthProviders,
  AuthSwitch,
  Button,
  Checkbox,
  EmailField,
  Field,
  FieldError,
  FieldItem,
  FieldLabel,
  Form,
  type FormResult,
  Input,
  Link,
  PasswordField,
  PasswordStrength,
  passwordRule,
  safeUrl,
  useFormSubmit,
  useGoneOn,
  useReturnPath,
  useWaitUntil,
} from "glowyx-ui";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { labels as ourLabels, strength as ourStrength } from "./sign-up-card-data";
import { pretendToSignUp, sampleNote } from "./sign-up-card-sample";

export interface SignUpValues {
  /** Without the spaces around it. */
  name: string;
  /** Without the spaces around it. With `invitedEmail`, that one. */
  email: string;
  /** As it was typed, spaces and all. */
  password: string;
  /** Whether somebody wants your news. Nobody has ticked it for them. */
  news: boolean;
  /** Whether the tick of `consent` is set. Only there with one. */
  consent?: boolean | undefined;
}

/**
 * What your server said. For an address that has an account already say `{ ok: true }`, as for a new one,
 * and let the mail tell its owner.
 */
export type SignUpAnswer =
  | {
      ok: true;
      /** Where to go instead of `inboxHref`. */
      data?: { href?: string | undefined } | undefined;
    }
  | {
      ok: false;
      /**
       * The address has an account. Whoever asks your server reads this too, so it tells everybody who is
       * with you. Only for products where that is no secret.
       */
      taken?: boolean | undefined;
      /** What is wrong with one field, in words for people, such as a password that was in a leak. */
      errors?: Partial<Record<"name" | "email" | "password", string>> | undefined;
      /** Words of your own, for what isn't about one field. */
      message?: string | undefined;
      /** After how many seconds it may be tried again. */
      retryAfter?: number | undefined;
    };

/** Asks your server. `signal` is aborted when nobody waits for the answer any more. */
export type SignUpAction = (
  values: SignUpValues,
  options: { signal: AbortSignal },
) => Promise<SignUpAnswer>;

export interface SignUpCardFormProps {
  onSignUp?: SignUpAction | undefined;
  /** Called when a provider without an `href` is pressed. */
  onProviderSelect?: ((id: string) => unknown) | undefined;
  /** Takes people on. Hears the address, so that the next page can say it. Default: loads that page. */
  onDone?: ((path: string, account: { email: string }) => void) | undefined;
  providers: readonly AuthProviderOption[];
  /** Whether to ask for a name. */
  withName: boolean;
  /** The address that an invitation went to. It stands there and can't be changed. */
  invitedEmail?: string | undefined;
  defaultEmail?: string | undefined;
  /** The words of the tick for news. `null` has none. */
  news: ReactNode;
  /** The words of a tick without which nobody goes on, where a sentence isn't enough by law. */
  consent?: ReactNode;
  /** The fewest characters of a password. Ask for the same on your server. */
  minLength: number;
  /** The page after this one. `null` goes where somebody wanted to go, for an account that is ready at once. */
  inboxHref: string | null;
  signInHref?: string | undefined;
  /** Where the form goes without a script. */
  action?: string | undefined;
  next?: string | null | undefined;
  home?: string | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  strength?: Partial<typeof ourStrength> | undefined;
  locale: string;
}

/** The providers and the form: the part of the card that runs in the browser. */
export function SignUpCardForm({
  onSignUp,
  onProviderSelect,
  onDone,
  providers,
  withName,
  invitedEmail,
  defaultEmail,
  news,
  consent,
  minLength,
  inboxHref,
  signInHref,
  action,
  next,
  home,
  labels: ownLabels,
  strength,
  locale,
}: SignUpCardFormProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { path, carry } = useReturnPath({ next, home });
  const form = useRef<HTMLFormElement>(null);
  const [isSample, setIsSample] = useState(false);
  const [taken, setTaken] = useState(false);
  /** Whether the server has refused the password that is there: a list knows more than our bars. */
  const [refused, setRefused] = useState(false);
  /** What others know of this person, so that it is no good as a password. */
  const [known, setKnown] = useState<string[]>([]);

  const ask = onSignUp ?? pretendToSignUp;
  const { submit, pending, errors, message, retryAt, done, reset } = useFormSubmit<
    SignUpValues,
    { href?: string | undefined }
  >(
    async (values, options): Promise<FormResult<{ href?: string | undefined }>> => {
      const answer = await ask(values, options);
      if (answer.ok) return answer;
      const { taken = false, errors, message, retryAfter } = answer;
      setTaken(taken);
      setRefused(Boolean(errors?.password));
      return {
        ok: false,
        errors: { ...errors, ...(taken && { email: labels.taken }) },
        message,
        retryAfter,
      };
    },
    {
      onDone: (data, { email }) => {
        if (!onSignUp) return setIsSample(true);
        const href = data?.href ?? inboxHref;
        // Your own server may lead elsewhere. A script is no place.
        const to = (href && safeUrl(carry(href), { schemes: ["https", "http"] })?.href) || path;
        if (onDone) onDone(to, { email });
        else window.location.assign(to);
      },
      offlineMessage: labels.offline,
      // The button stays busy while the next page loads.
      holdOnSuccess: onSignUp !== undefined,
    },
  );
  const { waiting, time } = useWaitUntil(retryAt, locale);
  useGoneOn(pending && !done, reset);

  // Back from the next page with the back button, such as to mend the address: the browser shows this one
  // as it was left. A new field is empty, so the password is gone and the rest is there.
  const [visit, setVisit] = useState(0);
  useEffect(() => {
    const onPageShow = ({ persisted }: PageTransitionEvent) => {
      if (persisted) setVisit((last) => last + 1);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  /** From the page itself: a password manager may have filled it in before the script was there. */
  const typed = (field: string) =>
    String((form.current && new FormData(form.current).get(field)) ?? "");
  // A field that somebody passes by is no mistake. It is one after a press on the button.
  const pressed = useRef(false);
  const needed = (words: string) => (value: unknown) =>
    pressed.current && !String(value || "").trim() ? words : null;
  const isGoodEnough = (value: unknown) =>
    needed(labels.noPassword)(value) ??
    passwordRule(2, {
      minLength,
      context: [typed("name"), typed("email")],
      messages: { length: labels.shortPassword, weak: () => labels.weakPassword },
    })(value);

  const wait = waiting && labels.wait(time);
  const problem = [message, wait].filter(Boolean).join(" ");
  const said = isSample ? sampleNote : !problem && retryAt !== null && !waiting ? labels.goOn : "";

  return (
    <>
      <AuthProviders
        layout="grid"
        providers={providers.map((one) => ({ ...one, href: one.href && carry(one.href) }))}
        onProviderSelect={onProviderSelect ?? (() => setIsSample(true))}
        labels={{
          group: labels.providers,
          continueWith: labels.continueWith,
          more: labels.moreProviders,
        }}
      />
      {providers.length > 0 && <AuthDivider>{labels.or}</AuthDivider>}
      <Form
        ref={form}
        aria-label={labels.form}
        // A press before the script is there never puts a password into the address.
        method="post"
        action={action}
        errors={errors}
        validationMode="onBlur"
        onSubmitCapture={() => {
          pressed.current = true;
        }}
        onBlur={() => setKnown([typed("name"), typed("email")])}
        onChange={() => {
          // What is typed after the press is about another account.
          if (pending && !done) reset();
          setIsSample(false);
        }}
        onFormSubmit={() => {
          if (waiting) return;
          submit({
            name: typed("name").trim(),
            email: typed("email").trim(),
            password: typed("password"),
            news: typed("news") !== "",
            ...(consent && { consent: typed("consent") !== "" }),
          });
        }}
        className={`gap-5 ${action === undefined ? "noscript:hidden" : ""}`}
      >
        {withName && (
          <Field name="name" validate={needed(labels.noName)}>
            <FieldLabel>{labels.name}</FieldLabel>
            {/* One field for all of it: not everybody has a first name and a last one. */}
            <Input aria-required autoComplete="name" />
            <FieldError />
          </Field>
        )}
        {invitedEmail === undefined ? (
          <Field name="email" validate={needed(labels.noEmail)}>
            <FieldLabel>{labels.email}</FieldLabel>
            <EmailField
              aria-required
              autoComplete="username"
              defaultValue={defaultEmail}
              onValueChange={() => setTaken(false)}
              suggestionText={labels.suggestion}
              labels={{
                invalid: labels.invalidEmail,
                use: labels.useEmail,
                keep: labels.keepEmail,
              }}
            />
            <FieldError />
            {taken && signInHref !== undefined && (
              <Link href={carry(signInHref)} className="self-start text-sm">
                {labels.takenAction}
              </Link>
            )}
          </Field>
        ) : (
          <AuthIdentity name="email" value={invitedEmail} />
        )}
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
              context={known}
              rulesLayout="none"
              labels={{ ...ourStrength, ...strength, hint: labels.hint(minLength) }}
              // Room for two lines from the start, so that the button stays where it is.
              className="[&_[data-slot=password-strength-advice]]:min-h-[2lh]"
            />
          )}
        </Field>
        {news && (
          <Field name="news">
            <FieldItem>
              <FieldLabel>
                <Checkbox />
                <span className="wrap-anywhere min-w-0">{news}</span>
              </FieldLabel>
            </FieldItem>
          </Field>
        )}
        {consent && (
          <Field name="consent" validate={needed(labels.noConsent)}>
            <FieldItem>
              <FieldLabel>
                <Checkbox aria-required />
                <span className="wrap-anywhere min-w-0">{consent}</span>
              </FieldLabel>
              <FieldError />
            </FieldItem>
          </Field>
        )}
        <div className="flex flex-col gap-3">
          <Button
            type="submit"
            loading={pending}
            disabled={waiting}
            focusableWhenDisabled
            className="wrap-anywhere h-auto min-h-10 w-full whitespace-normal py-2"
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

export interface SignUpCardSwitchProps {
  question: string;
  action: string;
  href: string;
  next?: string | null | undefined;
}

/** The way back to signing in, which takes the page that somebody wanted along. */
export function SignUpCardSwitch({ next, href, ...props }: SignUpCardSwitchProps) {
  const { carry } = useReturnPath({ next });
  return <AuthSwitch {...props} href={carry(href)} />;
}
