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
  Input,
  Item,
  ItemContent,
  ItemDescription,
  ItemList,
  ItemMedia,
  ItemTitle,
  OTPField,
  safeUrl,
  secondsToWait,
  type UsePasskeyOptions,
  useFormSubmit,
  useGoneOn,
  usePasskey,
  useReturnPath,
  useStepFocus,
  useWaitUntil,
} from "glowyx-ui";
import {
  BellRingIcon,
  KeyRoundIcon,
  LifeBuoyIcon,
  type LucideIcon,
  MessageSquareIcon,
  ScrollTextIcon,
  SmartphoneIcon,
} from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { labels as ourLabels } from "./two-step-challenge-data";
import {
  pretendToAsk,
  pretendToCheck,
  pretendToSend,
  sampleNote,
} from "./two-step-challenge-sample";

/** One way of an account to show who is there. */
export interface TwoStepWay {
  /** What your server calls it, as an account can have two phones. */
  id: string;
  /**
   * `app`: digits from an authenticator. `passkey`: also a security key. `tap`: a yes on another device.
   * `text`: digits by text message. `recovery`: a code that was saved.
   */
  kind: "app" | "passkey" | "tap" | "text" | "recovery";
  /** What people know it by: the last digits of the number, or the name of the device. */
  to?: string | undefined;
  /** Of the recovery codes: how many are left, and of how many. */
  left?: number | undefined;
  of?: number | undefined;
  /** Whether your server has sent the text message before it sent this page. */
  sent?: boolean | undefined;
}

/** What your server said. `{ ok: false }` alone is a wrong code. */
export type TwoStepAnswer =
  | {
      ok: true;
      data?:
        | {
            /** Where to go instead of the page that somebody wanted. */
            href?: string | undefined;
            /** After a recovery code: how many are left. People are told before they go on. */
            left?: number | undefined;
          }
        | undefined;
    }
  | {
      ok: false;
      /** How many tries are left. `0`: this code, or this way, leads nowhere any more. */
      triesLeft?: number | undefined;
      /** The code has run out, or nobody answered on the other device. */
      expired?: boolean | undefined;
      /** Somebody said no on the other device. */
      denied?: boolean | undefined;
      /** Words of your own, in place of ours. */
      message?: string | undefined;
      /** After how many seconds it may be tried again. */
      retryAfter?: number | undefined;
    };

interface Chosen {
  /** The `id` of the way. */
  way: string;
  /** Whether this device isn't to be asked again for a while. */
  remember: boolean;
}

/** Has a code checked. A recovery code comes without spaces and dashes, in capitals. */
export type TwoStepCheck = (
  values: Chosen & { code: string },
  options: { signal: AbortSignal },
) => Promise<TwoStepAnswer>;

/** Has a code sent by text message. */
export type TwoStepSend = (
  values: Pick<Chosen, "way">,
  options: { signal: AbortSignal },
) => Promise<
  { ok: true } | { ok: false; message?: string | undefined; retryAfter?: number | undefined }
>;

/**
 * Asks another device and answers once somebody has pressed something there. Call `show` with the number
 * to pick there. `signal` is aborted when somebody takes another way: take the question back then.
 */
export type TwoStepTap = (
  values: Chosen,
  options: { signal: AbortSignal; show: (number: string) => void },
) => Promise<TwoStepAnswer>;

/** The moment so many seconds from now, and back. */
const inSeconds = (seconds: number) => Date.now() + seconds * 1000;
const secondsTo = (moment: number) => Math.max(0, Math.ceil((moment - Date.now()) / 1000));

export interface TwoStepChallengeFormProps {
  /** Who is signing in. */
  account: string;
  /** The ways of this account, the one that worked last time first. */
  ways: readonly TwoStepWay[];
  brand?: ReactNode;
  headingLevel: 1 | 2 | 3 | 4 | 5;
  onCheck?: TwoStepCheck | undefined;
  onSend?: TwoStepSend | undefined;
  onTap?: TwoStepTap | undefined;
  /** For the ways that are a passkey: what `usePasskey` needs from your server, which also gets the tick. */
  passkey?:
    | {
        getSignInOptions?: UsePasskeyOptions["getSignInOptions"];
        onCredential: (
          ...given: [...Parameters<UsePasskeyOptions["onCredential"]>, values: Chosen]
        ) => ReturnType<UsePasskeyOptions["onCredential"]>;
      }
    | undefined;
  /** Takes people on, with a path of this site. Default: loads that page. */
  onDone?: ((path: string) => void) | undefined;
  /** How many digits a code has. */
  length: number;
  /** For how many days a device can be left alone. `0` has no tick, and the last digit sends the code. */
  rememberDays: number;
  /** Puts the focus into the first field as the page loads, for a page that people come to by a button. */
  focusOnLoad: boolean;
  /** How long to wait before each new text message, in seconds. */
  waits: readonly number[];
  /** Names this sign-in, so that the wait goes on after a reload. */
  resendId?: string | undefined;
  /** Where somebody goes who isn't `account`. `null` has no way. */
  signInHref: string | null;
  /** Where new recovery codes are made. `null` has no way. */
  newCodesHref: string | null;
  /** What to have at hand for somebody without any of the ways. */
  support: readonly ReactNode[];
  /** Where they write. `null` has no such way. */
  supportHref: string | null;
  next?: string | null | undefined;
  home?: string | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  locale: string;
  titleId: string;
}

const icons: Record<TwoStepWay["kind"], LucideIcon> = {
  app: SmartphoneIcon,
  passkey: KeyRoundIcon,
  tap: BellRingIcon,
  text: MessageSquareIcon,
  recovery: ScrollTextIcon,
};

const wide = "wrap-anywhere h-auto min-h-10 w-full whitespace-normal py-2 text-center";
const quiet = "wrap-anywhere h-auto min-h-6 self-start whitespace-normal px-0 text-start";

/** As it was printed, or as somebody read it aloud: the dashes and the spaces are only for the eye. */
const plain = (code: string) => code.replace(/[^\p{L}\p{N}]/gu, "").toUpperCase();

/** The chosen way, the list of the others, and what comes after: the part that runs in the browser. */
export function TwoStepChallengeForm({
  account,
  ways,
  brand,
  headingLevel,
  onCheck,
  onSend,
  onTap,
  passkey,
  onDone,
  length,
  rememberDays,
  focusOnLoad,
  waits,
  resendId,
  signInHref,
  newCodesHref,
  support,
  supportHref,
  next,
  home,
  labels: ownLabels,
  locale,
  titleId,
}: TwoStepChallengeFormProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { path, carry } = useReturnPath({ next, home });
  const Heading = `h${headingLevel}` as "h1";

  const [chosen, setChosen] = useState(ways[0]?.id);
  const [view, setView] = useState<"way" | "others" | "help" | "used">("way");
  const way = ways.find(({ id }) => id === chosen) ?? ways[0];
  const step = way || view === "used" ? view : "help";
  const title = useStepFocus<HTMLHeadingElement>(step === "way" ? `way ${way?.id}` : step);

  const [remember, setRemember] = useState(false);
  const [code, setCode] = useState("");
  /** How often the field has begun anew: nothing was said yet about what it asks for now. */
  const [codes, setCodes] = useState(0);
  /** Whether this code, or this way, can't lead anywhere any more. */
  const [isDead, setIsDead] = useState(false);
  /** The ways whose text message has gone out. */
  const [sent, setSent] = useState<readonly string[]>([]);
  /** What to pick on the other device. */
  const [number, setNumber] = useState<string | null>(null);
  const [isSample, setIsSample] = useState(false);
  /** After a recovery code: how many are left, and where it goes on. */
  const [used, setUsed] = useState<{ left: number; to: string } | null>(null);

  const leave = (to: string) => {
    if (onDone) onDone(to);
    else window.location.assign(to);
  };

  /** Your server's answer to a code or to a tap, sorted into what stands at the field and what below. */
  const ask = useFormSubmit<TwoStepWay, Extract<TwoStepAnswer, { ok: true }>["data"]>(
    async ({ id, kind }, { signal }) => {
      const values = { way: id, remember: remember && kind !== "recovery" };
      const answer =
        kind === "tap"
          ? await (onTap ?? pretendToAsk)(values, {
              signal,
              show: (number) => {
                if (!signal.aborted) setNumber(String(number));
              },
            })
          : await (onCheck ?? pretendToCheck)(
              { ...values, code: kind === "recovery" ? plain(code) : code },
              { signal },
            );
      if (answer.ok || signal.aborted) return answer;
      setNumber(null);
      const { triesLeft, expired, denied, message } = answer;
      const retryAfter = secondsToWait(answer.retryAfter);
      if (message || retryAfter) return { ok: false, message, retryAfter };
      if (kind === "tap" || kind === "passkey") {
        const { tap } = labels;
        return { ok: false, message: denied || !expired ? tap.denied : tap.expired };
      }
      const words = labels[kind];
      const isSpent = triesLeft === 0;
      setIsDead(isSpent || (expired === true && kind === "text"));
      const wrong = triesLeft ? `${words.wrong} ${labels.left(triesLeft)}` : words.wrong;
      return {
        ok: false,
        errors: { code: expired ? words.expired : isSpent ? words.spent : wrong },
      };
    },
    {
      onDone: (data, { kind }) => {
        setNumber(null);
        const isOurs = kind === "tap" ? onTap : onCheck;
        // Your own server may lead elsewhere. A script is no place.
        const to =
          (data?.href && safeUrl(carry(data.href), { schemes: ["https", "http"] })?.href) || path;
        if (data?.left !== undefined) {
          setUsed({ left: data.left, to });
          setView("used");
        } else if (isOurs) leave(to);
        else {
          ask.reset();
          setIsSample(true);
        }
      },
      offlineMessage: labels.offline,
      // The button stays busy while the next page loads.
      holdOnSuccess: onCheck !== undefined || onTap !== undefined,
    },
  );
  const [keyRetryAt, setKeyRetryAt] = useState<number | null>(null);
  const retryAt = way?.kind === "passkey" ? keyRetryAt : ask.retryAt;
  const { waiting, time } = useWaitUntil(retryAt, locale);
  useGoneOn(ask.pending && !ask.done, ask.reset);

  /** Until when the server sends no message, by the way: the first one was refused. */
  const [pauses, setPauses] = useState<Record<string, number>>({});
  /** The first text message of a way. Those after it are the business of AuthResend. */
  const first = useFormSubmit<TwoStepWay>(
    async ({ id }, options): Promise<FormResult> => {
      const answer = await (onSend ?? pretendToSend)({ way: id }, options);
      if (answer.ok) return answer;
      const retryAfter = secondsToWait(answer.retryAfter);
      if (!retryAfter) return { ok: false, message: answer.message };
      // One that came before is still good, so its field has to be there.
      setSent((last) => [...last, id]);
      setPauses((last) => ({ ...last, [id]: inSeconds(retryAfter) }));
      return { ok: false, message: answer.message ?? labels.resend.tooMany };
    },
    { onDone: (_, { id }) => setSent((last) => [...last, id]), offlineMessage: labels.offline },
  );
  const isSent = way?.sent || sent.includes(way?.id ?? "");

  /** The way that was begun last, while somebody is still there. */
  const place = useRef<TwoStepWay | null>(null);
  const keys = usePasskey({
    getSignInOptions: passkey?.getSignInOptions,
    onCredential: async (credential, action): Promise<FormResult> => {
      const one = place.current;
      // Whoever has taken another way meanwhile stays there.
      if (one?.kind !== "passkey") return { ok: false, canceled: true };
      const values = { way: one.id, remember };
      const answer = (await passkey?.onCredential(credential, action, values)) ?? { ok: true };
      if (answer.ok) {
        if (place.current === one) leave(path);
        return answer;
      }
      const retryAfter = secondsToWait(answer.retryAfter);
      if (!retryAfter) return answer;
      setKeyRetryAt(inSeconds(retryAfter));
      // Below the button it says when it goes on, and not that this passkey is no good.
      return { ...answer, canceled: !answer.message };
    },
    labels: labels.passkeyFailures,
  });

  const begin = (one: TwoStepWay) => {
    setIsSample(false);
    place.current = one;
    if (one.kind === "text") first.submit(one);
    else if (one.kind === "tap") ask.submit(one);
    else if (one.kind === "passkey") {
      setKeyRetryAt(null);
      if (passkey) keys.signIn();
      else setIsSample(true);
    }
  };

  /** Goes to a way by a press in the list, which begins it at once: nobody has to press twice. */
  const choose = (one: TwoStepWay) => {
    setChosen(one.id);
    setView("way");
    setCode("");
    setCodes((last) => last + 1);
    setIsDead(false);
    if (one.kind !== "text" || !(one.sent || sent.includes(one.id))) begin(one);
  };

  /** Away from a way. What is under way there is dropped, and what is typed stays for who comes back. */
  const show = (view: "way" | "others" | "help") => {
    place.current = null;
    // Why a way has come to its end is still true for whoever comes back to it.
    if (!isDead) ask.reset();
    first.reset();
    setNumber(null);
    setIsSample(false);
    setView(view);
  };

  // A field that somebody passes by is no mistake. It is one after a press on the button.
  const pressed = useRef(false);

  const to = way?.to ?? "";
  const words = way && labels[way.kind];
  const say = (text: string | ((to: string) => string)) =>
    typeof text === "string" ? text : text(to);
  const head = {
    way: words && { title: say(words.title), description: say(words.description) },
    others: { title: labels.othersTitle, description: null },
    help: { title: labels.helpTitle, description: labels.help },
    used: { title: labels.usedTitle, description: used && labels.used(used.left) },
  }[step];

  const problem = [
    way?.kind === "passkey" ? keys.failure?.message : (first.message ?? ask.message),
    waiting && labels.wait(time),
  ]
    .filter(Boolean)
    .join(" ");
  const said = isSample ? sampleNote : retryAt !== null && !waiting ? labels.goOn : "";
  const notice = (
    // Below the button, so that nothing slides under a finger that presses again.
    <AuthNotice tone={problem ? "error" : "info"} toneLabel={problem ? labels.error : undefined}>
      {problem || said}
    </AuthNotice>
  );

  const tick = rememberDays > 0 && way?.kind !== "recovery" && (
    <Field name="remember">
      <FieldItem>
        <FieldLabel>
          <Checkbox checked={remember} onCheckedChange={setRemember} disabled={ask.pending} />
          <span className="wrap-anywhere min-w-0">{labels.remember(rememberDays)}</span>
        </FieldLabel>
      </FieldItem>
    </Field>
  );

  /** For the ways that need a press and nothing typed. */
  const press = (one: TwoStepWay, submit: string, pending: boolean) => (
    <div className="flex flex-col gap-3">
      <Button
        loading={pending}
        disabled={waiting}
        focusableWhenDisabled
        onClick={() => begin(one)}
        className={wide}
      >
        {submit}
      </Button>
      {notice}
    </div>
  );

  const field = (one: TwoStepWay) => (
    <Form
      key={`${one.id} ${codes}`}
      aria-label={labels.form}
      // A press before the script is there never puts the code into the address.
      method="post"
      errors={ask.errors}
      validationMode="onBlur"
      onSubmitCapture={() => {
        pressed.current = true;
      }}
      onFormSubmit={() => {
        if (waiting || isDead) return;
        first.reset();
        ask.submit(one);
      }}
      className="gap-4"
    >
      {one.kind === "recovery" ? (
        <Field
          name="code"
          validate={(value) => (pressed.current && !plain(String(value)) ? labels.noCode : null)}
        >
          <FieldLabel>{labels.recovery.name}</FieldLabel>
          <Input
            aria-required
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            readOnly={ask.pending || isDead}
            value={code}
            onValueChange={(next) => {
              setCode(next);
              setIsSample(false);
            }}
            className="font-mono tracking-wider"
          />
          <div className="min-h-[2lh] text-sm [&:has([data-slot=field-error])_[data-slot=field-description]]:hidden">
            <FieldDescription>{labels.recoveryHint}</FieldDescription>
            <FieldError />
          </div>
        </Field>
      ) : (
        <Field name="code">
          <FieldLabel>{labels.code}</FieldLabel>
          <OTPField
            size="lg"
            required
            length={length}
            groups={[Math.ceil(length / 2), Math.floor(length / 2)]}
            // With a tick below, the last digit would send the code before anybody gets there.
            autoSubmit={!tick}
            // And not disabled: that would close the keyboard of a phone and lose the place.
            readOnly={ask.pending || isDead}
            autoFocus={focusOnLoad && codes === 0 && view === "way"}
            slotLabel={labels.digit}
            value={code}
            onValueChange={(next) => {
              setCode(next);
              setIsSample(false);
            }}
          />
          {/* One place for the hint and for what went wrong, so that the button stays where it is. */}
          <div className="min-h-[2lh] text-sm [&:has([data-slot=field-error])_[data-slot=field-description]]:hidden">
            {!tick && <FieldDescription>{labels.autoHint}</FieldDescription>}
            {/* The browser has words of its own for too few digits. */}
            <FieldError {...(code.length < length && { children: labels.tooShort(length) })} />
          </div>
        </Field>
      )}
      {tick}
      <div className="flex flex-col gap-3">
        <Button
          type="submit"
          loading={ask.pending}
          disabled={waiting || isDead}
          focusableWhenDisabled
          className={wide}
        >
          {labels.submit}
        </Button>
        {notice}
      </div>
    </Form>
  );

  const body = (one: TwoStepWay) => {
    if (one.kind === "app" || one.kind === "recovery") return field(one);
    if (one.kind === "passkey") {
      return (
        <>
          {tick}
          {press(one, labels.passkey.submit, keys.pending)}
        </>
      );
    }
    if (one.kind === "tap") {
      return (
        <>
          {/* Always there, or a screen reader wouldn't notice the number as it comes. */}
          <div role="status" className={number === null ? "sr-only" : "flex flex-col gap-1"}>
            {number !== null && (
              <>
                <span className="font-mono font-semibold text-5xl tabular-nums leading-none">
                  {number}
                </span>{" "}
                <span className="wrap-anywhere text-muted-foreground text-sm leading-6">
                  {labels.tap.waiting(to)}
                </span>
              </>
            )}
          </div>
          {tick}
          {press(one, labels.tap.submit(to), ask.pending)}
        </>
      );
    }
    if (!isSent) {
      return (
        <>
          {tick}
          {press(one, labels.text.submit, first.pending)}
        </>
      );
    }
    const pause = pauses[one.id];
    return (
      <>
        {field(one)}
        <AuthResend
          locale={locale}
          id={resendId && `${resendId}-${one.id}`}
          waits={pause ? [secondsTo(pause), ...waits.slice(1), waits.at(-1) ?? 30] : waits}
          // Once it is the only way on, it is the button that stands out.
          variant={isDead ? "default" : "outline"}
          offlineMessage={labels.offline}
          send={async (signal) => {
            const answer = await (onSend ?? pretendToSend)({ way: one.id }, { signal });
            if (!answer.ok) {
              const retryAfter = secondsToWait(answer.retryAfter);
              const message = answer.message ?? (retryAfter && labels.resend.tooMany);
              return { ok: false, message: message || undefined, retryAfter };
            }
            if (!signal.aborted) {
              ask.reset();
              setCode("");
              setCodes((last) => last + 1);
              setIsDead(false);
            }
            return answer;
          }}
          labels={labels.resend}
        />
      </>
    );
  };

  const hint = ({ kind, to = "", left, of }: TwoStepWay) => {
    if (kind === "recovery") return labels.recovery.hint(left, of);
    const { hint } = labels[kind];
    return typeof hint === "string" ? hint : hint(to);
  };
  const others = ways.filter(({ id }) => id !== way?.id);
  const hasOthers = others.length > 0;
  /** A small button that leads on without sending anything. */
  const turn = (text: string, view: "way" | "others" | "help", stands = false) => (
    <Button
      variant={stands ? "outline" : "link"}
      onClick={() => show(view)}
      className={stands ? wide : quiet}
    >
      {text}
    </Button>
  );

  return (
    <>
      <AuthHeader>
        {brand}
        <AuthTitle ref={title} tabIndex={-1} id={titleId} render={<Heading />}>
          {head?.title}
        </AuthTitle>
        {head?.description && <AuthDescription>{head.description}</AuthDescription>}
      </AuthHeader>
      {step !== "used" && (
        <AuthIdentity
          value={account}
          changeHref={signInHref === null ? undefined : carry(signInHref)}
          changeLabel={labels.notYou}
        />
      )}
      {step === "way" && way && (
        <>
          <div className="flex flex-col gap-4 noscript:hidden">{body(way)}</div>
          <p className="hidden text-muted-foreground text-sm noscript:block">{labels.noScript}</p>
          {(hasOthers || supportHref !== null) && (
            <div className="flex flex-col noscript:hidden">
              {hasOthers
                ? turn(labels.others, "others", isDead && way.kind !== "text")
                : turn(labels.cant, "help")}
            </div>
          )}
        </>
      )}
      {step === "others" && (
        <div className="flex flex-col gap-4">
          <ItemList variant="separated" aria-labelledby={titleId}>
            {others.map((one) => {
              const Icon = icons[one.kind];

              return (
                <Item key={one.id} onClick={() => choose(one)}>
                  <ItemMedia>
                    <Icon />
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle lines={3}>{labels[one.kind].name}</ItemTitle>
                    <ItemDescription lines={3}>{hint(one)}</ItemDescription>
                  </ItemContent>
                </Item>
              );
            })}
          </ItemList>
          <div className="flex flex-wrap justify-between gap-x-6 gap-y-2">
            {turn(labels.back, "way")}
            {supportHref !== null && turn(labels.none, "help")}
          </div>
        </div>
      )}
      {step === "help" && (
        <div className="flex flex-col gap-4">
          <ul className="flex list-disc flex-col gap-1.5 ps-5 text-sm leading-6 marker:text-muted-foreground">
            {support.map((one, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a list of words that never changes its order
              <li key={index} className="wrap-anywhere">
                {one}
              </li>
            ))}
          </ul>
          <p className="wrap-anywhere text-muted-foreground text-sm leading-6">
            {labels.helpWarning}
          </p>
          {supportHref !== null && (
            <a href={supportHref} className={cn(buttonVariants(), wide)}>
              <LifeBuoyIcon aria-hidden="true" />
              {labels.helpSubmit}
            </a>
          )}
          {way && turn(labels.back, hasOthers ? "others" : "way")}
        </div>
      )}
      {step === "used" && used && (
        <div className="flex flex-col gap-3">
          {newCodesHref !== null && used.left < 3 && (
            <a href={carry(newCodesHref)} className={cn(buttonVariants(), wide)}>
              {labels.newCodes}
            </a>
          )}
          <Button
            variant={newCodesHref !== null && used.left < 3 ? "outline" : "default"}
            onClick={() => (onCheck ? leave(used.to) : setIsSample(true))}
            className={wide}
          >
            {labels.submit}
          </Button>
          <AuthNotice tone="info">{isSample ? sampleNote : ""}</AuthNotice>
          {newCodesHref !== null && used.left > 2 && (
            <a
              href={carry(newCodesHref)}
              className={cn(buttonVariants({ variant: "link" }), quiet)}
            >
              {labels.newCodes}
            </a>
          )}
        </div>
      )}
    </>
  );
}
