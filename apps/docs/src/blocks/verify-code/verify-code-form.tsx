"use client";

import {
  AuthAddress,
  AuthDescription,
  AuthLegal,
  AuthNotice,
  AuthPanel,
  AuthResend,
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  type FormResult,
  Link,
  OTPField,
  safeUrl,
  secondsToWait,
  useFormSubmit,
  useGoneOn,
  useReturnPath,
  useStableCallback,
  useWaitUntil,
} from "glowyx-ui";
import { type ReactNode, useEffect, useState } from "react";
import { labels as ourLabels } from "./verify-code-data";
import { pretendToSend, pretendToVerify, sampleNote } from "./verify-code-sample";

/** What your server said about a code. `{ ok: false }` alone is a wrong one. */
export type VerifyCodeAnswer =
  | {
      ok: true;
      /** Where to go instead of the page that somebody wanted. */
      data?: { href?: string | undefined } | undefined;
    }
  | {
      ok: false;
      /** How many tries this code has left. With 0 only a new one helps. */
      triesLeft?: number | undefined;
      /** Whether it was right once and has run out. */
      expired?: boolean | undefined;
      /** Words of your own, for what isn't about the code. */
      message?: string | undefined;
      /** After how many seconds it may be tried again. */
      retryAfter?: number | undefined;
    };

/** Asks your server. `signal` is aborted when nobody waits for the answer any more. */
export type VerifyCodeAction = (
  code: string,
  options: { signal: AbortSignal },
) => Promise<VerifyCodeAnswer>;

/** Has a new code sent, which ends the old one. */
export type VerifyCodeSend = (options: { signal: AbortSignal }) => Promise<
  | {
      ok: true;
      /** How long the new code works, in seconds. */
      expiresIn?: number | undefined;
      retryAfter?: number | undefined;
    }
  | { ok: false; message?: string | undefined; retryAfter?: number | undefined }
>;

export interface VerifyCodeFormProps {
  /** What stands above the boxes. */
  children?: ReactNode;
  onVerify?: VerifyCodeAction | undefined;
  onResend?: VerifyCodeSend | undefined;
  /** Has the code said by a call, for whom no message reaches. */
  onCall?: VerifyCodeSend | undefined;
  /** Takes people on, with a path of this site. Default: loads that page. */
  onDone?: ((path: string) => void) | undefined;
  /** How many digits a code has. */
  length: number;
  /** How long the code still works as the page loads, in seconds. */
  expiresIn?: number | undefined;
  lasts?: ReactNode;
  /** Names what was sent, so that the wait goes on after a reload. Never the address itself. */
  resendId?: string | undefined;
  /** How long to wait before each new code, in seconds. */
  waits: readonly number[];
  /**
   * Puts the focus into the first box as the page loads, so that a phone opens its keyboard and offers
   * the code. For a page that people come to by a button on the one before.
   */
  focusOnLoad: boolean;
  next?: string | null | undefined;
  home?: string | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  locale: string;
}

/** The card with the boxes, the button and the way to a new code: the part that runs in the browser. */
export function VerifyCodeForm({
  children,
  onVerify,
  onResend,
  onCall,
  onDone,
  length,
  expiresIn,
  lasts,
  resendId,
  waits,
  focusOnLoad,
  next,
  home,
  labels: ownLabels,
  locale,
}: VerifyCodeFormProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { path, carry } = useReturnPath({ next, home });
  const [code, setCode] = useState("");
  const [isSample, setIsSample] = useState(false);
  /** Whether this code can't lead anywhere any more, as your server says. */
  const [isDead, setIsDead] = useState(false);
  /** How many codes have gone out since the page is there. */
  const [codes, setCodes] = useState(0);

  // From how long it still works, and not from a time of your server's: clocks go wrong.
  const [until, setUntil] = useState<number | null>(null);
  const startClock = useStableCallback((seconds: number | undefined) =>
    setUntil(seconds === undefined ? null : Date.now() + seconds * 1000),
  );
  useEffect(() => startClock(expiresIn), [expiresIn, startClock]);
  const life = useWaitUntil(until, locale);
  const isOver = until !== null && !life.waiting;

  const { submit, pending, errors, message, retryAt, done, reset } = useFormSubmit<
    string,
    { href?: string | undefined }
  >(
    async (code, options): Promise<FormResult<{ href?: string | undefined }>> => {
      const answer = await (onVerify ?? pretendToVerify)(code, options);
      if (answer.ok) return answer;
      const { triesLeft, expired, message } = answer;
      const retryAfter = secondsToWait(answer.retryAfter);
      if (message || retryAfter) return { ok: false, message, retryAfter };
      setIsDead(expired === true || triesLeft === 0);
      const wrong = triesLeft ? `${labels.wrong} ${labels.left(triesLeft)}` : labels.wrong;
      return {
        ok: false,
        errors: { code: expired ? labels.expired : triesLeft === 0 ? labels.spent : wrong },
      };
    },
    {
      onDone: (data) => {
        if (!onVerify) return setIsSample(true);
        // Your own server may lead elsewhere. A script is no place.
        const { href } = data ?? {};
        const to = (href && safeUrl(carry(href), { schemes: ["https", "http"] })?.href) || path;
        if (onDone) onDone(to);
        else window.location.assign(to);
      },
      offlineMessage: labels.offline,
      // The button stays busy while the next page loads.
      holdOnSuccess: onVerify !== undefined,
    },
  );
  const { waiting, time } = useWaitUntil(retryAt, locale);
  useGoneOn(pending && !done, reset);

  /** Has a new code sent: what stands in the boxes is about the old one. */
  const send = (how: VerifyCodeSend | undefined) => async (signal: AbortSignal) => {
    const answer = await (how ?? pretendToSend)({ signal });
    if (answer.ok) {
      if (!signal.aborted) {
        reset();
        setCode("");
        setCodes((last) => last + 1);
        setIsDead(false);
        startClock(answer.expiresIn);
        if (!how) setIsSample(true);
      }
      return { ok: true as const, retryAfter: answer.retryAfter };
    }
    const retryAfter = secondsToWait(answer.retryAfter);
    const message = answer.message ?? (retryAfter && labels.resend.tooMany);
    return { ok: false as const, message: message || undefined, retryAfter };
  };

  const problem = [message, waiting && labels.wait(time)].filter(Boolean).join(" ");
  const said = isSample
    ? sampleNote
    : !problem && retryAt !== null && !waiting
      ? labels.goOn
      : isOver && !isDead && !pending
        ? labels.expired
        : "";

  return (
    <>
      <AuthPanel>
        {children}
        <Form
          aria-label={labels.form}
          // A press before the script is there never puts the code into the address.
          method="post"
          errors={errors}
          validationMode="onBlur"
          onFormSubmit={() => {
            if (!waiting && !isDead) submit(code);
          }}
          className="gap-4 noscript:hidden"
        >
          {/* A new code has new boxes, about which nothing was said yet. */}
          <Field key={codes} name="code">
            <FieldLabel>{labels.code}</FieldLabel>
            <OTPField
              size="lg"
              required
              length={length}
              groups={[Math.ceil(length / 2), Math.floor(length / 2)]}
              // A code that is changed in the middle waits for the button.
              autoSubmit
              // And not disabled: that would close the keyboard of a phone and lose the place.
              readOnly={pending || isDead}
              autoFocus={focusOnLoad && codes === 0}
              slotLabel={labels.digit}
              value={code}
              onValueChange={(next) => {
                setCode(next);
                setIsSample(false);
              }}
            />
            {/* One place for the hint and for what went wrong, so that the button stays where it is. */}
            <div className="min-h-[3lh] text-sm [&:has([data-slot=field-error])_[data-slot=field-description]]:hidden">
              <FieldDescription>{labels.hint}</FieldDescription>
              {/* The browser has words of its own for too few digits. */}
              <FieldError {...(code.length < length && { children: labels.tooShort(length) })} />
            </div>
          </Field>
          <div className="flex flex-col gap-3">
            <Button
              type="submit"
              loading={pending}
              disabled={waiting || isDead}
              focusableWhenDisabled
              className="wrap-anywhere h-auto min-h-10 w-full whitespace-normal py-2"
            >
              {labels.submit}
            </Button>
            <AuthNotice
              tone={problem ? "error" : "info"}
              toneLabel={problem ? labels.error : undefined}
            >
              {problem || said}
            </AuthNotice>
          </div>
        </Form>
        <p className="hidden text-muted-foreground text-sm noscript:block">{labels.noScript}</p>
        <div className="flex flex-col gap-3 noscript:hidden">
          <AuthResend
            locale={locale}
            id={resendId}
            waits={waits}
            // Once it is the only way on, it is the button that stands out.
            variant={isDead || isOver ? "default" : "outline"}
            offlineMessage={labels.resend.offline}
            send={send(onResend)}
            labels={labels.resend}
          />
          {onCall && (
            <AuthResend
              locale={locale}
              id={resendId && `${resendId}-call`}
              waits={waits}
              startWaiting={false}
              variant="ghost"
              offlineMessage={labels.resend.offline}
              send={send(onCall)}
              labels={{ ...labels.resend, ...labels.call }}
            />
          )}
        </div>
      </AuthPanel>
      {(lasts || until !== null) && (
        <AuthLegal>{life.waiting ? labels.until(life.time) : lasts}</AuthLegal>
      )}
    </>
  );
}

export interface VerifyCodeToProps {
  to: string;
  length: number;
  changeHref: string | null;
  next?: string | null | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
}

/** Where the code went, and a way out for whom it isn't. */
export function VerifyCodeTo({ to, length, changeHref, next, labels }: VerifyCodeToProps) {
  const words = { ...ourLabels, ...labels };
  const { carry } = useReturnPath({ next });
  return (
    <AuthDescription>
      {words.sentTo(<AuthAddress>{to}</AuthAddress>, length)}{" "}
      {changeHref !== null && <Link href={carry(changeHref)}>{words.change}</Link>}
    </AuthDescription>
  );
}
