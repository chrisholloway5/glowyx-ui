"use client";

import { cn } from "cn";
import {
  AuthAddress,
  AuthDescription,
  AuthHeader,
  AuthLegal,
  AuthNotice,
  AuthPanel,
  AuthResend,
  AuthSwitch,
  AuthTitle,
  Button,
  buttonVariants,
  EmailField,
  Field,
  FieldError,
  FieldLabel,
  Form,
  secondsToWait,
  useFormSubmit,
  useInterval,
  useReturnPath,
  useStepFocus,
  useWaitUntil,
} from "glowyx-ui";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { labels as ourLabels, type signIn as ourSignIn } from "./check-inbox-data";
import { pretendToSend, sampleNote } from "./check-inbox-sample";

/** What became of the mail, as your server knows it. */
export type CheckInboxStatus = "sent" | "bounced" | "expired" | "confirmed";

/** What your server said. */
export type CheckInboxAnswer =
  | {
      ok: true;
      /** After how many seconds it may be sent again, if not after those of `waits`. */
      retryAfter?: number | undefined;
      /** The new `resendId`, if the mail went to another address. */
      resendId?: string | undefined;
    }
  | {
      ok: false;
      /** Why not, in words for people. Don't say that an address has an account: let the mail tell. */
      message?: string | undefined;
      retryAfter?: number | undefined;
    };

/** Has the mail sent to this address. `signal` is aborted when nobody waits for the answer any more. */
export type CheckInboxChange = (
  email: string,
  options: { signal: AbortSignal },
) => Promise<CheckInboxAnswer>;

export interface CheckInboxFormProps {
  errand?: ReactNode;
  brand?: ReactNode;
  /** A picture above the title. `null` has none. */
  picture: ReactNode;
  title: ReactNode;
  lead: ReactNode;
  mail?: ReactNode;
  hint?: ReactNode;
  lasts?: ReactNode;
  signIn: typeof ourSignIn | null;
  email: string;
  onResend?: CheckInboxChange | undefined;
  /**
   * Puts another address in the place of the first and writes to it. `null` has no way to do so, as for
   * an address that somebody else has invited.
   */
  onChangeAddress?: CheckInboxChange | null | undefined;
  /**
   * Asks your server what became of the mail. It runs again and again while the page can be seen, and at
   * once when somebody comes back to it.
   */
  onCheck?: ((options: { signal: AbortSignal }) => Promise<CheckInboxStatus>) | undefined;
  /** How long to wait after each `onCheck`, in seconds. */
  checkEvery: number;
  /** What your server knows as the page loads. */
  defaultStatus: CheckInboxStatus;
  /** Takes people on, with a path of this site. Default: loads that page. */
  onDone?: ((path: string) => void) | undefined;
  /** The page for the code, if the mail holds one. */
  codeHref?: string | undefined;
  /** Names the mail, so that the wait goes on after a reload. Never the address itself. */
  resendId?: string | undefined;
  /** How long to wait before each further mail, in seconds. */
  waits: readonly number[];
  next?: string | null | undefined;
  home?: string | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  locale: string;
  titleId: string;
  headingLevel: 1 | 2 | 3 | 4 | 5;
}

/** All that the page says, since the address in it can change. */
export function CheckInboxForm({
  errand,
  brand,
  picture,
  title,
  lead,
  mail,
  hint,
  lasts,
  signIn,
  email: firstEmail,
  onResend,
  onChangeAddress,
  onCheck,
  checkEvery,
  defaultStatus,
  onDone,
  codeHref,
  resendId,
  waits,
  next,
  home,
  labels: ownLabels,
  locale,
  titleId,
  headingLevel,
}: CheckInboxFormProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { path, carry } = useReturnPath({ next, home });
  const Heading = `h${headingLevel}` as "h1";
  /** The mail that people look for now. */
  const [now, setNow] = useState({ email: firstEmail, id: resendId, mails: 1 });
  const [status, setStatus] = useState(defaultStatus);
  const [isSample, setIsSample] = useState(false);
  const [isChanging, setIsChanging] = useState(false);
  // Into the field, and back to the button that led there.
  const stop = useStepFocus<HTMLButtonElement & HTMLInputElement>(isChanging ? "change" : "look");

  // What was asked about the mail before this one is no news.
  const asking = useRef<AbortController | null>(null);
  const forget = () => {
    asking.current?.abort();
    setStatus("sent");
  };
  useEffect(() => () => asking.current?.abort(), []);
  useInterval(
    async () => {
      const own = new AbortController();
      asking.current = own;
      try {
        const answer = await onCheck?.({ signal: own.signal });
        if (answer && !own.signal.aborted) setStatus(answer);
      } catch {
        // No answer this time. The next one is soon.
      }
    },
    onCheck && status !== "confirmed" ? checkEvery * 1000 : null,
    { immediate: true, whenHidden: "pause" },
  );

  const isDone = useRef(false);
  useEffect(() => {
    if (status !== "confirmed" || isDone.current) return;
    isDone.current = true;
    if (onDone) onDone(path);
    else window.location.assign(path);
  }, [status, onDone, path]);

  const change = onChangeAddress ?? pretendToSend;
  const { submit, pending, message, retryAt, reset } = useFormSubmit<
    { email: string },
    { id?: string | undefined }
  >(
    async ({ email }, options) => {
      const answer = await change(email, options);
      return answer.ok
        ? { ok: true, data: { id: answer.resendId } }
        : { ...answer, retryAfter: secondsToWait(answer.retryAfter) };
    },
    {
      onDone: (data, { email }) => {
        forget();
        setNow(({ mails }) => ({ email, id: data?.id, mails: mails + 1 }));
        setIsChanging(false);
        setIsSample(!onChangeAddress);
      },
      offlineMessage: labels.offline,
    },
  );
  const { waiting, time } = useWaitUntil(retryAt, locale);
  // A field that somebody passes by is no mistake. It is one after a press on the button.
  const pressed = useRef(false);

  const problem = [message, waiting && labels.wait(time)].filter(Boolean).join(" ");
  const said = !problem && retryAt !== null && !waiting ? labels.goOn : "";
  const isBad = status === "bounced" || status === "expired";

  return (
    <>
      <AuthPanel>
        {errand}
        <AuthHeader>
          {brand}
          {picture}
          <AuthTitle id={titleId} render={<Heading />}>
            {title}
          </AuthTitle>
          <AuthDescription>{lead}</AuthDescription>
          <AuthDescription className="pb-1 text-base">
            <AuthAddress>{now.email}</AuthAddress>
          </AuthDescription>
          {mail && <AuthDescription>{mail}</AuthDescription>}
          {hint && <AuthDescription>{hint}</AuthDescription>}
        </AuthHeader>
        {/* What became of the mail, which nobody has asked for. */}
        <AuthNotice
          tone={isBad ? "error" : status === "confirmed" ? "success" : "info"}
          toneLabel={isBad ? labels.error : undefined}
        >
          {status !== "sent"
            ? labels[status]
            : isSample
              ? sampleNote
              : now.mails > 1 && labels.changed(<AuthAddress>{now.email}</AuthAddress>)}
        </AuthNotice>
        {codeHref !== undefined && (
          <a
            href={carry(codeHref)}
            className={cn(
              buttonVariants(),
              "wrap-anywhere h-auto min-h-10 w-full whitespace-normal py-2 text-center",
            )}
          >
            {labels.code}
          </a>
        )}
        <div className="flex flex-col items-start gap-3 noscript:hidden">
          <AuthResend
            locale={locale}
            // Another mail has a wait of its own.
            key={now.mails}
            id={now.id}
            waits={waits}
            // A mail that is of no use needs a new one at once.
            startWaiting={!(isBad && now.mails === 1)}
            offlineMessage={labels.resend.offline}
            send={async (signal) => {
              const answer = await (onResend ?? pretendToSend)(now.email, { signal });
              if (answer.ok) {
                if (!signal.aborted) forget();
                if (!onResend) setIsSample(true);
                return { ok: true, retryAfter: answer.retryAfter };
              }
              const retryAfter = secondsToWait(answer.retryAfter);
              const message = answer.message ?? (retryAfter && labels.resend.tooMany);
              return { ok: false, message: message || undefined, retryAfter };
            }}
            labels={labels.resend}
            className="w-full"
          />
          {onChangeAddress !== null &&
            (isChanging ? (
              <Form
                aria-label={labels.form}
                method="post"
                validationMode="onBlur"
                onSubmitCapture={() => {
                  pressed.current = true;
                }}
                // What is typed after the press is another address.
                onChange={() => pending && reset()}
                onFormSubmit={(_, { event }) => {
                  if (waiting) return;
                  const typed = new FormData(event.target as HTMLFormElement);
                  submit({ email: String(typed.get("email") ?? "").trim() });
                }}
                className="mt-2 w-full gap-4"
              >
                <Field
                  name="email"
                  validate={(value) =>
                    pressed.current && !String(value ?? "").trim() ? labels.noEmail : null
                  }
                >
                  <FieldLabel>{labels.email}</FieldLabel>
                  <EmailField
                    ref={stop}
                    aria-required
                    autoComplete="username"
                    defaultValue={now.email}
                    suggestionText={labels.suggestion}
                    labels={{
                      invalid: labels.invalidEmail,
                      use: labels.useEmail,
                      keep: labels.keepEmail,
                    }}
                  />
                  <FieldError />
                </Field>
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="submit"
                      loading={pending}
                      disabled={waiting}
                      focusableWhenDisabled
                      className="wrap-anywhere h-auto min-h-10 max-w-full whitespace-normal py-2"
                    >
                      {labels.submit}
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        reset();
                        setIsChanging(false);
                      }}
                      className="wrap-anywhere h-auto min-h-10 max-w-full whitespace-normal py-2"
                    >
                      {labels.cancel}
                    </Button>
                  </div>
                  <AuthNotice
                    tone={problem ? "error" : "info"}
                    toneLabel={problem ? labels.error : undefined}
                  >
                    {problem || said}
                  </AuthNotice>
                </div>
              </Form>
            ) : (
              <Button
                ref={stop}
                variant="link"
                onClick={() => setIsChanging(true)}
                className="wrap-anywhere h-auto min-h-10 max-w-full whitespace-normal px-0 py-2 text-start"
              >
                {labels.change}
              </Button>
            ))}
        </div>
      </AuthPanel>
      {(lasts || onCheck || signIn) && (
        <div className="flex w-full max-w-88 flex-col gap-2">
          {(lasts || onCheck) && (
            <AuthLegal>
              {lasts} {onCheck && labels.goesOn}
            </AuthLegal>
          )}
          {signIn && <AuthSwitch {...signIn} href={carry(signIn.href)} className="text-xs" />}
        </div>
      )}
    </>
  );
}
