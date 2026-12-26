"use client";

import {
  AuthDivider,
  AuthNotice,
  type AuthProviderOption,
  AuthProviders,
  AuthSwitch,
  Button,
  Checkbox,
  Field,
  FieldError,
  FieldItem,
  FieldLabel,
  Form,
  type FormResult,
  Input,
  Link,
  PasswordField,
  safeUrl,
  type UsePasskeyOptions,
  useFormSubmit,
  useGoneOn,
  usePasskey,
  useReturnPath,
  useWaitUntil,
} from "glowyx-ui";
import { KeyRoundIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { labels as ourLabels } from "./sign-in-card-data";
import { pretendToSignIn, sampleNote } from "./sign-in-card-sample";

export interface SignInValues {
  /** Without the spaces around it. */
  username: string;
  /** As it was typed, spaces and all. */
  password: string;
  /** Whether to stay signed in on this device. */
  remember: boolean;
}

/**
 * What your server said. `{ ok: false }` alone is a pair that doesn't match, and the card finds the words.
 * There is no way to say which of the two is wrong, as that would tell a stranger who has an account.
 */
export type SignInAnswer =
  | {
      ok: true;
      /** Where to go instead of back to the page, such as to the second step. */
      data?: { href?: string | undefined } | undefined;
    }
  | {
      ok: false;
      /** Words of your own, for what isn't about the pair: signing in is closed for an hour. */
      message?: string | undefined;
      /** After how many seconds it may be tried again. Count the tries of unknown addresses as well. */
      retryAfter?: number | undefined;
    };

/** Asks your server. `signal` is aborted when nobody waits for the answer any more. */
export type SignInAction = (
  values: SignInValues,
  options: { signal: AbortSignal },
) => Promise<SignInAnswer>;

export interface SignInCardFormProps {
  onSignIn?: SignInAction | undefined;
  /** For signing in with a passkey: what `usePasskey` needs from your server. `null` has no button for it. */
  passkey?: Pick<UsePasskeyOptions, "getSignInOptions" | "onCredential"> | null | undefined;
  /** Called when a provider without an `href` is pressed. */
  onProviderSelect?: ((id: string) => unknown) | undefined;
  /** Takes people on, with a path of this site. Default: loads that page. */
  onDone?: ((path: string) => void) | undefined;
  /** Hears the address when the link to a new password is followed, so that nobody types it twice. */
  onForgot?: ((username: string) => void) | undefined;
  providers: readonly AuthProviderOption[];
  /** The id of the account from elsewhere that was used last on this device, from a cookie of yours. */
  lastProvider?: string | undefined;
  /** Whether one can sign in with a password at all. */
  withPassword: boolean;
  forgotHref: string | null;
  defaultUsername?: string | undefined;
  /** Where the form goes without a script. */
  action?: string | undefined;
  next?: string | null | undefined;
  home?: string | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  locale: string;
}

/** The providers, the form and the passkey: the part of the card that runs in the browser. */
export function SignInCardForm({
  onSignIn,
  passkey,
  onProviderSelect,
  onDone,
  onForgot,
  providers,
  lastProvider,
  withPassword,
  forgotHref,
  defaultUsername,
  action,
  next,
  home,
  labels: ownLabels,
  locale,
}: SignInCardFormProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { path, carry } = useReturnPath({ next, home });
  const form = useRef<HTMLFormElement>(null);
  /** Which of the ways has something to say. */
  const [way, setWay] = useState<"form" | "passkey" | "sample">("form");

  const goOn = (href?: string) => {
    // Your own server may lead elsewhere, as an organisation has a page of its own. A script is no place.
    const to = (href && safeUrl(carry(href), { schemes: ["https", "http"] })?.href) || path;
    if (onDone) onDone(to);
    else window.location.assign(to);
  };

  const ask = onSignIn ?? pretendToSignIn;
  const { submit, pending, errors, message, retryAt, done, reset } = useFormSubmit<
    SignInValues,
    { href?: string | undefined }
  >(
    async (values, options): Promise<FormResult<{ href?: string | undefined }>> => {
      const answer = await ask(values, options);
      if (answer.ok) return answer;
      const { message, retryAfter } = answer;
      return message || retryAfter
        ? { ok: false, message, retryAfter }
        : { ok: false, errors: { password: labels.wrong } };
    },
    {
      onDone: (data) => (onSignIn ? goOn(data?.href) : setWay("sample")),
      offlineMessage: labels.offline,
      // The button stays busy while the next page loads.
      holdOnSuccess: onSignIn !== undefined,
    },
  );
  const { waiting, time } = useWaitUntil(retryAt, locale);
  useGoneOn(pending && !done, reset);

  const keys = usePasskey({
    getSignInOptions: passkey?.getSignInOptions,
    onCredential: async (credential, what) => {
      const answer = await passkey?.onCredential(credential, what);
      if (!answer || answer.ok) goOn();
      return answer;
    },
    // Among the suggestions of the address field, too.
    suggest: Boolean(passkey),
      // One from the suggestions of the address field comes without a press on the button.
      reset();
      setWay("passkey");
    labels: labels.passkeyFailures,
  });

  // Back from the page behind the door with the back button: the browser shows this one as it was left,
  // with the password in it. A new field is empty.
  const [visit, setVisit] = useState(0);
  useEffect(() => {
    const onPageShow = ({ persisted }: PageTransitionEvent) => {
      if (persisted) setVisit((last) => last + 1);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const problem =
    way === "passkey"
      ? keys.failure?.message
      : [message, waiting && labels.wait(time)].filter(Boolean).join(" ");
  const said =
    way === "sample" ? sampleNote : !problem && retryAt !== null && !waiting ? labels.goOn : "";
  const notice = (
    <AuthNotice tone={problem ? "error" : "info"} toneLabel={problem ? labels.error : undefined}>
      {problem || said}
    </AuthNotice>
  );

  const passkeyButton = passkey !== null && (
    <Button
      variant={withPassword ? "ghost" : "default"}
      loading={keys.pending}
      onClick={() => {
        reset();
        setWay(passkey ? "passkey" : "sample");
        if (passkey) keys.signIn();
      }}
      className="h-auto min-h-10 w-full whitespace-normal py-2 noscript:hidden"
    >
      <KeyRoundIcon />
      <span className="wrap-anywhere min-w-0">{labels.passkey}</span>
    </Button>
  );

  return (
    <>
      <AuthProviders
        layout="grid"
        providers={providers.map((one) => ({ ...one, href: one.href && carry(one.href) }))}
        onProviderSelect={onProviderSelect ?? (() => setWay("sample"))}
        lastUsed={lastProvider}
        labels={{
          group: labels.providers,
          continueWith: labels.continueWith,
          lastUsed: labels.lastUsed,
          more: labels.moreProviders,
        }}
      />
      {providers.length > 0 && (withPassword || passkey !== null) && (
        <AuthDivider>{labels.or}</AuthDivider>
      )}
      {withPassword ? (
        <>
          <Form
            ref={form}
            aria-label={labels.form}
            // A press before the script is there never puts a password into the address.
            method="post"
            action={action}
            errors={errors}
            // What is typed after the press is about another pair, and so is what was said of the last one:
            // left at the password, it would hold the form back while only the address is mended.
            onChange={() => ((pending && !done) || errors.password) && reset()}
            onFormSubmit={(_, { event }) => {
              if (waiting || keys.pending) return;
              // From the page itself: a password manager may have filled it in before the script was there.
              const typed = new FormData(event.target as HTMLFormElement);
              setWay("form");
              submit({
                username: String(typed.get("username") ?? "").trim(),
                password: String(typed.get("password") ?? ""),
                remember: typed.has("remember"),
              });
            }}
            className={`@container/form gap-5 ${action === undefined ? "noscript:hidden" : ""}`}
          >
            <Field
              name="username"
              validate={(value) => (String(value ?? "").trim() ? null : labels.noUsername)}
            >
              <FieldLabel>{labels.username}</FieldLabel>
              {/* No type="email", which refuses addresses with an accent. Your server knows them all. */}
              <Input
                required
                inputMode="email"
                autoComplete="username webauthn"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                dir="ltr"
                defaultValue={defaultUsername}
                // Physical sides: text-right. An address is written from the left, and stands at the start.
                className="rtl:text-right"
              />
              <FieldError />
            </Field>
            {/* The link stands beside the label where there is room, and comes after the field for the keys. */}
            <Field
              key={visit}
              name="password"
              validate={(value) => (value ? null : labels.noPassword)}
              className="@3xs/form:grid @3xs/form:grid-cols-[minmax(40%,1fr)_minmax(0,auto)] gap-x-3 @3xs/form:*:col-span-2"
            >
              <FieldLabel className="@3xs/form:col-[1]!">{labels.password}</FieldLabel>
              <PasswordField
                required
                autoComplete="current-password"
                // A browser brings the field into view, and with it the button below.
                className="[&_input]:scroll-mb-36"
                labels={{
                  show: labels.showPassword,
                  hide: labels.hidePassword,
                  shown: labels.passwordShown,
                  hidden: labels.passwordHidden,
                  capsLock: labels.capsLock,
                }}
              />
              {forgotHref !== null && (
                <Link
                  href={carry(forgotHref)}
                  variant="quiet"
                  onClick={() =>
                    onForgot?.(
                      String(new FormData(form.current as HTMLFormElement).get("username")),
                    )
                  }
                  className="wrap-anywhere @3xs/form:row-start-1 @3xs/form:text-end text-sm @3xs/form:col-[2]!"
                >
                  {labels.forgot}
                </Link>
              )}
              <FieldError />
            </Field>
            <Field name="remember">
              <FieldItem>
                <FieldLabel>
                  <Checkbox />
                  <span className="wrap-anywhere min-w-0">{labels.remember}</span>
                </FieldLabel>
              </FieldItem>
            </Field>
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
              {notice}
              {passkeyButton}
            </div>
          </Form>
          {action === undefined && (
            <p className="hidden text-muted-foreground text-sm noscript:block">{labels.noScript}</p>
          )}
        </>
      ) : (
        <>
          {passkeyButton}
          {notice}
        </>
      )}
    </>
  );
}

export interface SignInCardSwitchProps {
  question: string;
  action: string;
  href: string;
  next?: string | null | undefined;
}

/** The way to a new account, which takes the page that somebody wanted along. */
export function SignInCardSwitch({ next, href, ...props }: SignInCardSwitchProps) {
  const { carry } = useReturnPath({ next });
  return <AuthSwitch {...props} href={carry(href)} />;
}
