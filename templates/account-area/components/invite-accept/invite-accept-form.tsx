"use client";

import { cn } from "cn";
import {
  AuthAddress,
  AuthDescription,
  AuthHeader,
  AuthIdentity,
  AuthLegal,
  AuthNotice,
  AuthPanel,
  AuthResend,
  AuthSwitch,
  AuthTitle,
  Avatar,
  AvatarFallback,
  AvatarGroup,
  type AvatarGroupPerson,
  Button,
  buttonVariants,
  Callout,
  Field,
  FieldError,
  FieldLabel,
  Form,
  type FormResult,
  Input,
  PasswordField,
  PasswordStrength,
  type PlainDate,
  passwordRule,
  safeUrl,
  secondsToWait,
  useFormSubmit,
  useGoneOn,
  useReturnPath,
  useReturns,
  useStepFocus,
  useWaitUntil,
  withReturnPath,
} from "glowyx-ui";
import { type ReactNode, useRef, useState, useSyncExternalStore } from "react";
import { labels as ourLabels, strength as ourStrength } from "./invite-accept-data";
import { pretendToAsk, pretendToJoin, sampleNote } from "./invite-accept-sample";

/**
 * Who stands before the page, and what has become of the invitation. Your server knows it.
 *
 * `ready`: signed in with the invited address. `other`: signed in with another one. `known`: signed out,
 * and the address has an account. `new`: signed out. `member`: there already. `expired`, `withdrawn`,
 * `full`: nobody can join now. `company`: only through the organisation's own sign-in.
 */
export type InviteState =
  "ready" | "other" | "known" | "new" | "member" | "expired" | "withdrawn" | "full" | "company";

export interface Invite {
  /** Who invites. The name is what they call themselves, so it is only ever shown as words. */
  inviter: {
    name: string;
    picture?: ReactNode;
    /** `false` for somebody whose own address was never confirmed. People are warned then. */
    confirmed?: boolean | undefined;
  };
  workspace: { name: string; picture?: ReactNode };
  /** The address that the invitation went to. */
  email: string;
  /** How many are in it. */
  people?: number | undefined;
  /** Some of them, to look at. */
  faces?: readonly AvatarGroupPerson[] | undefined;
  /** The last day on which it works. */
  lastDay?: PlainDate | undefined;
}

/** What your server said. */
export type InviteAnswer =
  | {
      ok: true;
      /** Where to go instead of `next` or `home`, such as into the workspace. */
      data?: { href?: string | undefined } | undefined;
    }
  | {
      ok: false;
      /** What has become of the invitation since the page was opened. */
      state?: InviteState | undefined;
      /** What is wrong with single fields, in words for people. */
      errors?: { name?: string | undefined; password?: string | undefined } | undefined;
      /** Words of your own, for what isn't about a field. */
      message?: string | undefined;
      /** After how many seconds it may be tried again. */
      retryAfter?: number | undefined;
    };

type Options = { signal: AbortSignal };

/** `current` joins with the account that somebody is signed in with, and not with the invited address. */
export type InviteJoin = (
  values: { as: "invited" | "current" },
  options: Options,
) => Promise<InviteAnswer>;

export type InviteSignUp = (
  values: { name: string; password: string },
  options: Options,
) => Promise<InviteAnswer>;

/** Asks whoever invites: for a new invitation, for one to the `current` address, or for room. */
export type InviteAsk = (
  values: { for: "again" | "current" | "room" },
  options: Options,
) => Promise<
  { ok: true } | { ok: false; message?: string | undefined; retryAfter?: number | undefined }
>;

export interface InviteAcceptFormProps {
  invite: Invite;
  /** What people may do there. */
  role?: ReactNode;
  state: InviteState;
  /** The address that somebody is signed in with, for `other`. */
  signedInAs: string;
  /** Whether the workspace lets people in with another address than the invited one. */
  allowOther: boolean;
  headingLevel: 1 | 2 | 3 | 4 | 5;
  onJoin?: InviteJoin | undefined;
  onSignUp?: InviteSignUp | undefined;
  onAsk?: InviteAsk | undefined;
  /** Takes people on, with a path of this site. Default: loads that page. */
  onDone?: ((path: string) => void) | undefined;
  signInHref: string;
  /** Where somebody changes to another account. */
  switchHref: string;
  companyHref: string;
  /** Where “Not now” leads, and the way on from an invitation that has ended. `null` has no such way. */
  laterHref: string | null;
  /** The fewest characters of a password. Ask for the same on your server. */
  minLength: number;
  /** Where the forms go without a script. */
  action?: string | undefined;
  next?: string | null | undefined;
  home?: string | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  strength?: Partial<typeof ourStrength> | undefined;
  locale: string;
  titleId: string;
}

const wide = "wrap-anywhere h-auto min-h-10 w-full whitespace-normal py-2 text-center";
const quiet = "wrap-anywhere h-auto min-h-6 self-start whitespace-normal px-0 text-start";

const onPopState = (callback: () => void) => {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
};
const thisPage = () => window.location.pathname + window.location.search;
const nobodyKnows = () => null;

/** The invitation and the way that fits whoever stands before it: the part that runs in the browser. */
export function InviteAcceptForm({
  invite,
  role,
  state: givenState,
  signedInAs,
  allowOther,
  headingLevel,
  onJoin,
  onSignUp,
  onAsk,
  onDone,
  signInHref,
  switchHref,
  companyHref,
  laterHref,
  minLength,
  action,
  next,
  home,
  labels: ownLabels,
  strength,
  locale,
  titleId,
}: InviteAcceptFormProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { path, carry } = useReturnPath({ next, home });
  const Heading = `h${headingLevel}` as "h1";
  // From the page where somebody signs in they come back to this one, to press "Join" here.
  const here = useSyncExternalStore(onPopState, thisPage, nobodyKnows);
  const andBack = (href: string) => (here === null ? href : withReturnPath(href, here));

  /** What the server has said since, until the page itself knows better. */
  const [became, setBecame] = useState<InviteState | null>(null);
  const [lastGiven, setLastGiven] = useState(givenState);
  if (lastGiven !== givenState) {
    setLastGiven(givenState);
    setBecame(null);
  }
  const state = became ?? givenState;
  // The workspace may refuse the other address after all.
  const isAllowed = allowOther && became !== "other";
  const title = useStepFocus<HTMLHeadingElement>(`${state} ${isAllowed}`);
  const [isSample, setIsSample] = useState(false);
  /** Whether the server has refused the password that is there: a list knows more than our bars. */
  const [refused, setRefused] = useState(false);
  /** What others know of this person, so that it is no good as a password. */
  const [known, setKnown] = useState<string[]>([invite.email]);

  type Asked = { as: "invited" | "current" } | { name: string; password: string };
  const { submit, pending, errors, message, retryAt, done, reset } = useFormSubmit<
    Asked,
    { href?: string | undefined }
  >(
    async (values, options): Promise<FormResult<{ href?: string | undefined }>> => {
      const answer = await ("as" in values
        ? (onJoin ?? pretendToJoin)(values, options)
        : (onSignUp ?? pretendToJoin)(values, options));
      if (answer.ok || options.signal.aborted) return answer as FormResult<{ href?: string }>;
      const { state, errors, message } = answer;
      if (state) setBecame(state);
      setRefused(Boolean(errors?.password));
      return {
        ok: false,
        errors: errors as Record<string, string> | undefined,
        message,
        retryAfter: secondsToWait(answer.retryAfter),
        // The page says it, with another title.
        ...(state && { canceled: true }),
      };
    },
    {
      onDone: (data, values) => {
        if (!("as" in values ? onJoin : onSignUp)) {
          reset();
          return setIsSample(true);
        }
        // Your own server may lead elsewhere. A script is no place.
        const { href } = data ?? {};
        const to = (href && safeUrl(carry(href), { schemes: ["https", "http"] })?.href) || path;
        if (onDone) onDone(to);
        else window.location.assign(to);
      },
      offlineMessage: labels.offline,
      // The button stays busy while the next page loads.
      holdOnSuccess: onJoin !== undefined || onSignUp !== undefined,
    },
  );
  const { waiting, time } = useWaitUntil(retryAt, locale);
  useGoneOn(pending && !done, reset);

  // Back from the next page with the back button: the browser shows this one as it was left, with the
  // password in it. A new field is empty.
  const visit = useReturns();

  const form = useRef<HTMLFormElement>(null);
  /** From the page itself: a password manager may have filled it in before the script was there. */
  const typed = (field: string) =>
    String((form.current && new FormData(form.current).get(field)) ?? "");
  // A field that somebody passes by is no mistake. It is one after a press on the button.
  const pressed = useRef(false);
  const needed = (words: string) => (value: unknown) =>
    pressed.current && !String(value || "").trim() ? words : null;

  const { inviter, workspace, email, people, faces, lastDay } = invite;
  const who = inviter.name;
  const where = workspace.name;
  const words = {
    ready: { title: labels.title(who, where), description: role },
    other: { title: labels.title(who, where), description: role },
    known: { title: labels.title(who, where), description: role },
    new: { title: labels.title(who, where), description: role },
    company: { title: labels.title(who, where), description: labels.company(where) },
    member: { title: labels.memberTitle(where), description: labels.member },
    expired: { title: labels.expiredTitle, description: labels.expired(who, where) },
    withdrawn: { title: labels.withdrawnTitle, description: labels.withdrawn(who, where) },
    full: { title: labels.fullTitle(where), description: labels.full(who) },
  }[state];
  /** Whether somebody can still join by it. */
  const isOpen = ["ready", "other", "known", "new", "company"].includes(state);

  const problem = [message, waiting && labels.wait(time)].filter(Boolean).join(" ");
  const said = isSample ? sampleNote : !problem && retryAt !== null && !waiting ? labels.goOn : "";
  // Below the button, so that nothing slides under a finger that presses again.
  const notice = (
    <AuthNotice tone={problem ? "error" : "info"} toneLabel={problem ? labels.error : undefined}>
      {problem || said}
    </AuthNotice>
  );
  const noScript = action === undefined && (
    <p className="hidden text-muted-foreground text-sm noscript:block">{labels.noScript}</p>
  );
  const link = (text: string, href: string) => (
    <a href={href} className={cn(buttonVariants(), wide)}>
      {text}
    </a>
  );
  const ask = (text: string, what: Parameters<InviteAsk>[0]["for"], variant?: "outline") => (
    <AuthResend
      locale={locale}
      key={what}
      variant={variant ?? "default"}
      startWaiting={false}
      wait={60}
      offlineMessage={labels.offline}
      send={async (signal) => {
        const answer = await (onAsk ?? pretendToAsk)({ for: what }, { signal });
        if (answer.ok) return answer;
        const retryAfter = secondsToWait(answer.retryAfter);
        const message = answer.message ?? (retryAfter && labels.ask.tooMany);
        return { ok: false, message: message || undefined, retryAfter };
      }}
      labels={{ ...labels.ask, again: text }}
      // As wide as the other buttons, with the time beside it.
      className="[&_button]:flex-1 noscript:hidden"
    />
  );

  /** One press, and somebody is in it. It works without a script where `action` says so. */
  const join = (as: "invited" | "current", text: string, variant?: "outline") => (
    <Form
      method="post"
      action={action}
      aria-label={text}
      onFormSubmit={() => {
        if (!waiting) submit({ as });
      }}
      className={cn("gap-3", action === undefined && "noscript:hidden")}
    >
      <input type="hidden" name="as" value={as} />
      <Button
        type="submit"
        variant={variant ?? "default"}
        loading={pending}
        disabled={waiting}
        focusableWhenDisabled
        className={wide}
      >
        {text}
      </Button>
      {notice}
    </Form>
  );

  return (
    <>
      <AuthPanel>
        <AuthHeader>
          {(workspace.picture || inviter.picture) && (
            // A picture of what the title says.
            <div aria-hidden="true" className="flex items-end">
              <Avatar size="xl" shape="square">
                <AvatarFallback>{workspace.picture ?? where}</AvatarFallback>
              </Avatar>
              <Avatar className="-ms-4 -mb-2 ring-4 ring-card group-not-data-background/auth-page:@max-[30rem]/auth-page:ring-background">
                <AvatarFallback className="[&>svg]:size-full">
                  {inviter.picture ?? who}
                </AvatarFallback>
              </Avatar>
            </div>
          )}
          <AuthTitle ref={title} tabIndex={-1} id={titleId} render={<Heading />}>
            {words.title}
          </AuthTitle>
          {words.description && <AuthDescription>{words.description}</AuthDescription>}
        </AuthHeader>
        {isOpen && people !== undefined && people > 0 && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {faces && faces.length > 0 && (
              <AvatarGroup aria-hidden="true" size="sm" people={faces} />
            )}
            <span className="text-muted-foreground text-sm">{labels.people(people)}</span>
          </div>
        )}
        {isOpen && inviter.confirmed === false && (
          <Callout tone="warning" toneLabel={null} size="sm">
            {labels.unconfirmed(who)}
          </Callout>
        )}

        {state === "ready" && (
          <>
            <AuthIdentity
              value={email}
              changeHref={andBack(switchHref)}
              changeLabel={labels.notYou}
            />
            {/* On a phone with long words above it, the button stays in sight. */}
            <div className="@max-[30rem]/auth-page:sticky @max-[30rem]/auth-page:bottom-0 @max-[30rem]/auth-page:bg-background @max-[30rem]/auth-page:py-3">
              {join("invited", labels.join)}
            </div>
            {noScript}
          </>
        )}
        {state === "other" && (
          <>
            <p className="wrap-anywhere text-sm leading-6">
              {labels.other(
                <AuthAddress>{email}</AuthAddress>,
                signedInAs ? <AuthAddress>{signedInAs}</AuthAddress> : null,
              )}
            </p>
            <div className="flex flex-col gap-3">
              {link(labels.switch, andBack(switchHref))}
              {isAllowed
                ? join("current", labels.joinAs(signedInAs), "outline")
                : ask(labels.askForThis, "current", "outline")}
            </div>
            {isAllowed && noScript}
          </>
        )}
        {state === "known" && (
          <>
            <AuthIdentity value={email} />
            {link(labels.signInAndJoin, andBack(signInHref))}
          </>
        )}
        {state === "new" && (
          <>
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
              onBlur={() => setKnown([typed("name"), email])}
              onChange={() => {
                // What is typed after the press is about another account.
                if (pending && !done) reset();
                setIsSample(false);
              }}
              onFormSubmit={() => {
                if (!waiting) submit({ name: typed("name").trim(), password: typed("password") });
              }}
              className={cn("gap-5", action === undefined && "noscript:hidden")}
            >
              {/* The one that was invited, and no other: password managers keep it as the name. */}
              <AuthIdentity name="email" value={email} />
              <Field name="name" validate={needed(labels.noName)}>
                <FieldLabel>{labels.name}</FieldLabel>
                <Input aria-required autoComplete="name" />
                <FieldError />
              </Field>
              <Field
                key={visit}
                name="password"
                validate={(value) =>
                  needed(labels.noPassword)(value) ??
                  passwordRule(2, {
                    minLength,
                    context: [typed("name"), email],
                    messages: { length: labels.shortPassword, weak: () => labels.weakPassword },
                  })(value)
                }
              >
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
              <div className="flex flex-col gap-3">
                <Button
                  type="submit"
                  loading={pending}
                  disabled={waiting}
                  focusableWhenDisabled
                  className={wide}
                >
                  {labels.signUp}
                </Button>
                {notice}
              </div>
            </Form>
            {noScript}
            <AuthSwitch
              question={labels.haveAccount}
              action={labels.signIn}
              href={andBack(signInHref)}
            />
          </>
        )}
        {state === "company" && link(labels.companyAction, andBack(companyHref))}
        {state === "member" && link(labels.open(where), path)}
        {state === "expired" && ask(labels.askAgain(who), "again")}
        {state === "full" && ask(labels.askForRoom(who), "room")}
        {/* What leads nowhere any more needs a way on, too. */}
        {state !== "member" && laterHref !== null && (
          <a href={laterHref} className={cn(buttonVariants({ variant: "link" }), quiet)}>
            {isOpen ? labels.later : labels.home}
          </a>
        )}
      </AuthPanel>
      {isOpen && lastDay && (
        <AuthLegal suppressHydrationWarning>
          {labels.until(
            // The day on the calendar, wherever the server and whoever reads it are.
            new Intl.DateTimeFormat(locale, {
              weekday: "long",
              month: "long",
              day: "numeric",
              timeZone: "UTC",
            }).format(new Date(`${lastDay}T00:00:00Z`)),
          )}
        </AuthLegal>
      )}
    </>
  );
}
