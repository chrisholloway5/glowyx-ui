"use client";

import {
  AuthAddress,
  AuthDescription,
  AuthHeader,
  AuthNotice,
  AuthResend,
  AuthSwitch,
  AuthTitle,
  Button,
  Callout,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  EmailField,
  Field,
  FieldError,
  FieldLabel,
  Form,
  Link,
  secondsToWait,
  useFormSubmit,
  useGoneOn,
  useReturnPath,
  useStepFocus,
  useWaitUntil,
} from "glowyx-ui";
import { ChevronDownIcon } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import {
  labels as ourLabels,
  type otherWays as ourOtherWays,
  type signIn as ourSignIn,
} from "./forgot-password-data";
import { pretendToSend, sampleNote } from "./forgot-password-sample";

/**
 * What your server said. `{ ok: true }` for every address, with an account or without one, and after the
 * same time. `{ ok: false }` without a reason is shown as sent too, so that a slip of your server tells
 * nobody who has an account.
 */
export type ForgotPasswordAnswer =
  | { ok: true }
  | {
      ok: false;
      /** Words of your own, for what is so for every address. */
      message?: string | undefined;
      /** After how many seconds it may be tried again. Count the tries of unknown addresses as well. */
      retryAfter?: number | undefined;
    };

/** Asks your server. `signal` is aborted when nobody waits for the answer any more. */
export type ForgotPasswordAction = (
  values: { email: string },
  options: { signal: AbortSignal },
) => Promise<ForgotPasswordAnswer>;

export interface ForgotPasswordFormProps {
  title: ReactNode;
  description?: ReactNode;
  notice?: ReactNode;
  brand?: ReactNode;
  signIn: typeof ourSignIn | null;
  onRequest?: ForgotPasswordAction | undefined;
  /** The address from the page for signing in, so that nobody types it twice. */
  defaultEmail?: string | undefined;
  /**
   * Whether it was sent already, for the page with which your server answers a form without a script.
   * Give it the address as `defaultEmail`, or nobody sees a slip in it.
   */
  defaultSent?: boolean | undefined;
  /** How long to wait before each further mail, in seconds. */
  waits: readonly number[];
  linkMinutes: number;
  /** Where the form goes without a script. */
  action?: string | undefined;
  next?: string | null | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  locale: string;
  titleId: string;
  headingLevel: 1 | 2 | 3 | 4 | 5;
}

/** The question for the address, and in its place the answer: the part that runs in the browser. */
export function ForgotPasswordForm({
  title,
  description,
  notice,
  brand,
  signIn,
  onRequest,
  defaultEmail = "",
  defaultSent = false,
  waits,
  linkMinutes,
  action,
  next,
  labels: ownLabels,
  locale,
  titleId,
  headingLevel,
}: ForgotPasswordFormProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { carry } = useReturnPath({ next });
  const [email, setEmail] = useState(defaultEmail);
  const [isSent, setIsSent] = useState(defaultSent);
  // On to the answer, and back into the field.
  const stop = useStepFocus<HTMLHeadingElement & HTMLInputElement>(isSent ? "sent" : "ask");
  const Heading = `h${headingLevel}` as "h1";

  const ask: ForgotPasswordAction = async (values, options) => {
    const answer = await (onRequest ?? pretendToSend)(values, options);
    if (answer.ok) return answer;
    const { message, retryAfter } = answer;
    // Without a reason it may be that nobody has this address, which is nobody's business.
    return message || retryAfter !== undefined
      ? { ok: false, message, retryAfter: secondsToWait(retryAfter) }
      : { ok: true };
  };
  const { submit, pending, errors, message, retryAt, reset } = useFormSubmit(ask, {
    onDone: (_, values) => {
      setEmail(values.email);
      setIsSent(true);
    },
    offlineMessage: labels.offline,
  });
  const { waiting, time } = useWaitUntil(retryAt, locale);
  useGoneOn(pending, reset);

  // A field that somebody passes by is no mistake. It is one after a press on the button.
  const pressed = useRef(false);
  const problem = [message, waiting && labels.wait(time)].filter(Boolean).join(" ");
  const said = !problem && retryAt !== null && !waiting ? labels.goOn : "";

  if (isSent) {
    return (
      <>
        <AuthHeader>
          {brand}
          <AuthTitle ref={stop} tabIndex={-1} id={titleId} render={<Heading />}>
            {labels.sentTitle}
          </AuthTitle>
          <AuthDescription>
            {labels.sent(email ? <AuthAddress>{email}</AuthAddress> : labels.unnamed, linkMinutes)}
          </AuthDescription>
          <AuthDescription>{labels.sentHint}</AuthDescription>
        </AuthHeader>
        <div className="flex flex-col items-start gap-3 noscript:hidden">
          {email && (
            <AuthResend
              locale={locale}
              waits={waits}
              offlineMessage={labels.resend.offline}
              send={async (signal) => {
                const answer = await ask({ email }, { signal });
                return answer.ok
                  ? answer
                  : { ...answer, message: answer.message ?? labels.resend.tooMany };
              }}
              labels={labels.resend}
            />
          )}
          <Button
            variant="link"
            onClick={() => {
              reset();
              setIsSent(false);
            }}
            className="wrap-anywhere h-auto min-h-10 max-w-full whitespace-normal px-0 py-2 text-start"
          >
            {labels.other}
          </Button>
          {!onRequest && <AuthNotice tone="info">{sampleNote}</AuthNotice>}
        </div>
      </>
    );
  }
  return (
    <>
      <AuthHeader>
        {brand}
        <AuthTitle id={titleId} render={<Heading />}>
          {title}
        </AuthTitle>
        {description && <AuthDescription>{description}</AuthDescription>}
        {signIn && <AuthSwitch {...signIn} href={carry(signIn.href)} />}
      </AuthHeader>
      {notice && (
        <Callout tone="info" size="sm">
          {notice}
        </Callout>
      )}
      <Form
        aria-label={labels.form}
        method="post"
        action={action}
        errors={errors}
        validationMode="onBlur"
        onSubmitCapture={() => {
          pressed.current = true;
        }}
        // What is typed after the press is another address.
        onChange={() => pending && reset()}
        onFormSubmit={(_, { event }) => {
          if (waiting) return;
          // From the page itself: a password manager may have filled it in before the script was there.
          const typed = new FormData(event.target as HTMLFormElement);
          submit({ email: String(typed.get("email") ?? "").trim() });
        }}
        className={`gap-5 ${action === undefined ? "noscript:hidden" : ""}`}
      >
        <Field
          name="email"
          validate={(value) =>
            pressed.current && !String(value ?? "").trim() ? labels.noEmail : null
          }
        >
          <FieldLabel>{labels.email}</FieldLabel>
          {/* Nobody hears that an address is unknown, so this is the only one to see a slip in it. */}
          <EmailField
            ref={stop}
            aria-required
            autoComplete="username"
            defaultValue={email}
            suggestionText={labels.suggestion}
            labels={{ invalid: labels.invalidEmail, use: labels.useEmail, keep: labels.keepEmail }}
          />
          <FieldError />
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

export interface ForgotPasswordOthersProps {
  title: ReactNode;
  ways: typeof ourOtherWays;
  next?: string | null | undefined;
}

/** What helps somebody who can't open the mail. It stays the same on both steps. */
export function ForgotPasswordOthers({ title, ways, next }: ForgotPasswordOthersProps) {
  const { carry } = useReturnPath({ next });
  return (
    <Collapsible className="border-border border-t pt-3">
      <CollapsibleTrigger className="group/others flex min-h-8 w-full items-center gap-3 rounded-sm text-start font-medium text-sm">
        <span className="wrap-anywhere min-w-0 flex-1">{title}</span>
        <ChevronDownIcon
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-panel-open/others:rotate-180 motion-reduce:transition-none"
        />
      </CollapsibleTrigger>
      {/* In the page also while it is closed: it can be searched for, and read without scripts. */}
      <CollapsibleContent
        hiddenUntilFound
        className="noscript:block! noscript:[content-visibility:visible]!"
      >
        <ul className="flex flex-col gap-3 pt-3 pb-1">
          {ways.map(({ title, text, action, href }) => (
            <li key={title} className="wrap-anywhere text-pretty leading-6">
              <span className="block font-medium">{title}</span>
              <span className="text-muted-foreground">{text}</span>{" "}
              {href !== undefined && <Link href={carry(href)}>{action}</Link>}
            </li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}
