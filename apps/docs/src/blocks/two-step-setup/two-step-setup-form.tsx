"use client";

import { cn } from "cn";
import {
  AuthDescription,
  AuthHeader,
  AuthNotice,
  AuthResend,
  AuthTitle,
  Button,
  buttonVariants,
  Callout,
  ChoiceCardDescription,
  ChoiceCardGroup,
  ChoiceCardMedia,
  ChoiceCardTitle,
  CopyField,
  type CountryCode,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
  Form,
  type FormResult,
  OTPField,
  PhoneInput,
  QrCode,
  RadioCard,
  RadioGroup,
  Stepper,
  safeUrl,
  secondsToWait,
  type UsePasskeyOptions,
  useFormSubmit,
  useGoneOn,
  useLeaveGuard,
  usePasskey,
  useReturnPath,
  useReturns,
  useStableCallback,
  useStepFocus,
  useWaitUntil,
} from "glowyx-ui";
import { KeyRoundIcon, type LucideIcon, MessageSquareIcon, SmartphoneIcon } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { RecoveryCodes } from "./two-step-setup-codes";
import { labels as ourLabels } from "./two-step-setup-data";
import {
  pretendToConfirm,
  pretendToMake,
  pretendToStart,
  sampleNote,
} from "./two-step-setup-sample";

/** `app`: digits from an authenticator. `passkey`: also a security key. `text`: digits by text message. */
export type TwoStepKind = "app" | "passkey" | "text";

interface Refusal {
  ok: false;
  /** Words of your own, in place of ours. */
  message?: string | undefined;
  /** After how many seconds it may be tried again. */
  retryAfter?: number | undefined;
}

/**
 * Begins: makes a key for an app, or has a code sent to `phone`. Nothing is switched on by this, and
 * whoever goes away now has the account as it was.
 */
export type TwoStepStart = (
  values: { kind: "app" | "text"; account: string; phone?: string | undefined },
  options: { signal: AbortSignal },
) => Promise<
  | {
      ok: true;
      /** For an app: `otpauth://totp/…?secret=…`, with the key in it. */
      data?: { uri: string } | undefined;
    }
  | Refusal
>;

/** What your server says once it is on: the recovery codes, or none for an account that has some. */
export type TwoStepOn =
  { ok: true; data?: { codes?: readonly string[] | undefined } | undefined } | Refusal;

/** Looks at the first code and switches the second step on. `{ ok: false }` alone is a wrong code. */
export type TwoStepConfirm = (
  values: { kind: "app" | "text"; code: string; phone?: string | undefined },
  options: { signal: AbortSignal },
) => Promise<TwoStepOn | (Refusal & { expired?: boolean | undefined })>;

export interface TwoStepSetupFormProps {
  title: ReactNode;
  description?: ReactNode;
  brand?: ReactNode;
  headingLevel: 1 | 2 | 3 | 4 | 5;
  account: string;
  /** What your server can do, the one that you advise first. */
  kinds: readonly TwoStepKind[];
  /** `"codes"` only makes new recovery codes, for a second step that is on already. */
  only?: "codes" | undefined;
  onStart?: TwoStepStart | undefined;
  onConfirm?: TwoStepConfirm | undefined;
  /** For a passkey: what `usePasskey` needs from your server, which answers with the recovery codes. */
  passkey?:
    | {
        getCreateOptions: NonNullable<UsePasskeyOptions["getCreateOptions"]>;
        onCredential: (
          ...given: Parameters<UsePasskeyOptions["onCredential"]>
        ) => Promise<TwoStepOn>;
      }
    | undefined;
  /** Makes new recovery codes and ends the old ones, for `only="codes"`. */
  onMakeCodes?: ((options: { signal: AbortSignal }) => Promise<TwoStepOn>) | undefined;
  /** Takes people on, with a path of this site. Default: loads that page. */
  onDone?: ((path: string) => void) | undefined;
  /** How many days are left for an account that has to have a second step. At `0` there is no way around it. */
  daysLeft?: number | undefined;
  /** Where somebody goes who doesn't want to do it now. `null` has no way. */
  cancelHref: string | null;
  /** How many digits a code has. */
  length: number;
  /** How long to wait before each new text message, in seconds. */
  waits: readonly number[];
  /** Whose numbers people can write without a code. */
  country?: CountryCode | undefined;
  fileName: string;
  next?: string | null | undefined;
  home?: string | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  locale: string;
  titleId: string;
}

/** So long after the first press on a link, in ms, another one leaves without the answer. */
const PATIENCE = 3000;

/** The moment so many seconds from now. */
const inSeconds = (seconds: number) => Date.now() + seconds * 1000;
const hasRunOut = (since: number) => performance.now() - since > PATIENCE;

/** One try too many always has a time to wait, also when the server names none. */
const withWait = <Answer extends { ok: true } | Refusal>(answer: Answer): Answer =>
  answer.ok ? answer : { ...answer, retryAfter: secondsToWait(answer.retryAfter) };

const icons: Record<TwoStepKind, LucideIcon> = {
  app: SmartphoneIcon,
  passkey: KeyRoundIcon,
  text: MessageSquareIcon,
};

const wide = "wrap-anywhere h-auto min-h-10 w-full whitespace-normal py-2 text-center";
const quiet = "wrap-anywhere h-auto min-h-6 self-start whitespace-normal px-0 text-start";

/** The key in an address for an authenticator, in groups of four, as people type it. */
function keyIn(uri: string) {
  try {
    return (new URL(uri).searchParams.get("secret") ?? "").replace(/(.{4})(?=.)/g, "$1 ");
  } catch {
    return "";
  }
}

/** The three steps, one in the place of the other: the part that runs in the browser. */
export function TwoStepSetupForm({
  title,
  description,
  brand,
  headingLevel,
  account,
  kinds,
  only,
  onStart,
  onConfirm,
  passkey,
  onMakeCodes,
  onDone,
  daysLeft,
  cancelHref,
  length,
  waits,
  country,
  fileName,
  next,
  home,
  labels: ownLabels,
  locale,
  titleId,
}: TwoStepSetupFormProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { path, carry } = useReturnPath({ next, home });
  const Heading = `h${headingLevel}` as "h1";
  const pictureId = useId();

  const [step, setStep] = useState<"choose" | "prove" | "save" | "done">("choose");
  const [kind, setKind] = useState<TwoStepKind>(kinds[0] ?? "app");
  /** For an app: the address with the key. */
  const [uri, setUri] = useState<string | null>(null);
  /** For text messages: where the code went. */
  const [phone, setPhone] = useState<string | null>(null);
  const [codes, setCodes] = useState<readonly string[]>([]);
  const [code, setCode] = useState("");
  /** How often the boxes have begun anew. */
  const [round, setRound] = useState(0);
  /** Whether somebody with a small screen wants the picture all the same. */
  const [scans, setScans] = useState(false);
  /** Whether somebody has left without the codes, and come back. */
  const [hasLeft, setHasLeft] = useState(false);
  const heading = useStepFocus<HTMLHeadingElement>(phone === null ? step : `${step} code`);

  // Back with the back button, the browser shows this page as it was left, with the codes in it. The next
  // person at this device would read them, and whoever left was told that they are gone.
  const visit = useReturns();
  const [lastVisit, setLastVisit] = useState(visit);
  if (lastVisit !== visit) {
    setLastVisit(visit);
    if (step === "save") {
      setCodes([]);
      setHasLeft(true);
      setStep(only ? "choose" : "done");
    }
  }

  const isSample = only ? !onMakeCodes : kind === "passkey" ? !passkey : !(onStart && onConfirm);

  /** On, or renewed. The codes are in this page only until somebody has said that they are saved. */
  const isOn = (data: { codes?: readonly string[] | undefined } | undefined) => {
    if (data?.codes?.length) {
      setCodes(data.codes);
      setStep("save");
    } else finish();
  };
  const finish = () => {
    // Out of the page, or the back button would show them again.
    setCodes([]);
    setStep("done");
    if (!isSample) goOn();
  };
  const goOn = () => {
    if (onDone) onDone(path);
    else window.location.assign(path);
  };

  const start = useFormSubmit<{ kind: "app" | "text"; phone?: string }, { uri: string }>(
    async (values, options) =>
      withWait(await (onStart ?? pretendToStart)({ ...values, account }, options)),
    {
      onDone: (data, values) => {
        if (data) setUri(data.uri);
        if (values.phone) setPhone(values.phone);
        setStep("prove");
      },
      offlineMessage: labels.offline,
    },
  );

  /** Whether a code is with the server right now. */
  const isChecking = useRef(false);
  const confirm = useFormSubmit<string, { codes?: readonly string[] | undefined }>(
    async (code, options): Promise<FormResult<{ codes?: readonly string[] | undefined }>> => {
      if (kind === "passkey") return { ok: false };
      isChecking.current = true;
      const answer = await (onConfirm ?? pretendToConfirm)(
        { kind, code, ...(phone !== null && { phone }) },
        options,
      ).finally(() => {
        isChecking.current = false;
      });
      if (answer.ok) return answer;
      const { message } = answer;
      const retryAfter = secondsToWait(answer.retryAfter);
      if (message || retryAfter) return { ok: false, message, retryAfter };
      const isOver = "expired" in answer && answer.expired && kind === "text";
      return { ok: false, errors: { code: isOver ? labels.expired : labels.wrong[kind] } };
    },
    { onDone: isOn, offlineMessage: labels.offline },
  );

  const make = useFormSubmit<null, { codes?: readonly string[] | undefined }>(
    async (_, options) => {
      const answer = withWait(await (onMakeCodes ?? (() => pretendToMake()))(options));
      // The old ones may be dead by now, so nobody is told that all is well.
      if (answer.ok && !answer.data?.codes?.length) {
        throw new Error("onMakeCodes answered without any codes.");
      }
      return answer;
    },
    { onDone: isOn, offlineMessage: labels.offline },
  );

  const isWanted = useRef(false);
  /** Whether the last try with a passkey belongs to what is on the page. */
  const [hasTried, setHasTried] = useState(false);
  const [isHandedOver, setIsHandedOver] = useState(false);
  const [keyRetryAt, setKeyRetryAt] = useState<number | null>(null);
  const keys = usePasskey({
    getCreateOptions: passkey?.getCreateOptions,
    onCredential: async (credential, action): Promise<FormResult> => {
      // Whoever has gone back meanwhile wants none. The server never hears of it, so nothing is switched
      // on, and the browser is told to offer it to nobody.
      if (!passkey || !isWanted.current) {
        void keys.forget(credential.id);
        return { ok: false, canceled: true };
      }
      setIsHandedOver(true);
      try {
        const answer = await passkey.onCredential(credential, action);
        if (answer.ok) {
          isOn(answer.data);
          return { ok: true };
        }
        const retryAfter = secondsToWait(answer.retryAfter);
        if (retryAfter) setKeyRetryAt(inSeconds(retryAfter));
        // Below the button it says when it goes on, and not that this passkey is no good.
        return {
          ok: false,
          message: answer.message,
          canceled: Boolean(retryAfter) && !answer.message,
        };
      } finally {
        setIsHandedOver(false);
      }
    },
    labels: labels.passkeyFailures,
  });

  const makeKey = useStableCallback(() => {
    isWanted.current = true;
    setHasTried(true);
    setKeyRetryAt(null);
    if (passkey) keys.create();
    else make.submit(null);
  });

  const asked = only ? make : start.pending || start.message || start.retryAt ? start : confirm;
  const isKey = step === "prove" && kind === "passkey";
  const retryAt = isKey ? keyRetryAt : asked.retryAt;
  const { waiting, time } = useWaitUntil(retryAt, locale);
  useGoneOn(start.pending, start.reset);

  // From here on the second step may be on, and the answer is the only one with the recovery codes. So
  // nothing drops it: there is no way back, and a link that is pressed waits for it.
  const isSwitching = confirm.pending || make.pending || isHandedOver;
  const heldSince = useRef(0);
  const { proceed } = useLeaveGuard(isSwitching, {
    onAttempt: () => {
      // A server that says nothing keeps nobody here for good.
      if (heldSince.current && hasRunOut(heldSince.current)) proceed();
      else heldSince.current ||= performance.now();
    },
  });
  useEffect(() => {
    if (!isSwitching) heldSince.current = 0;
  }, [isSwitching]);

  const back = () => {
    if (isSwitching) return;
    isWanted.current = false;
    setHasTried(false);
    setKeyRetryAt(null);
    start.reset();
    confirm.reset();
    setUri(null);
    setPhone(null);
    setCode("");
    setScans(false);
    setStep("choose");
  };

  const problem = [
    isKey ? hasTried && keys.failure?.message : asked.message,
    waiting && labels.wait(time),
  ]
    .filter(Boolean)
    .join(" ");
  const said =
    step === "done" && isSample ? sampleNote : retryAt !== null && !waiting ? labels.goOn : "";
  /** The button that stands out, and what there is to say about it, below it. */
  const button = (text: string, loading: boolean, onClick?: () => void) => (
    <div className="flex flex-col gap-3">
      <Button
        type={onClick ? "button" : "submit"}
        loading={loading}
        disabled={waiting}
        focusableWhenDisabled
        onClick={onClick}
        className={wide}
      >
        {text}
      </Button>
      <AuthNotice tone={problem ? "error" : "info"} toneLabel={problem ? labels.error : undefined}>
        {problem || said}
      </AuthNotice>
    </div>
  );

  // A field that somebody passes by is no mistake. It is one after a press on the button.
  const pressed = useRef(false);

  const head = {
    choose: only
      ? { title: labels.newTitle, description: labels.new }
      : { title: title, description: description },
    prove: {
      app: { title: labels.appTitle, description: labels.app },
      passkey: { title: labels.passkeyTitle, description: labels.passkey },
      text:
        phone === null
          ? { title: labels.textTitle, description: labels.text }
          : {
              title: labels.sentTitle,
              // The plus stands before the digits in every language.
              description: labels.sent(<bdi dir="ltr">{phone}</bdi>),
            },
    }[kind],
    save: { title: labels.codesTitle, description: only ? labels.newCodes : labels.codes },
    done: hasLeft
      ? { title: labels.leftTitle, description: labels.left }
      : only
        ? { title: labels.newDoneTitle, description: labels.newDone }
        : { title: labels.doneTitle, description: labels.done },
  }[step];
  // A server that goes on counting is past the day.
  const days = daysLeft === undefined ? undefined : Math.max(0, daysLeft);

  const proof = (
    <Form
      key={round}
      aria-label={labels.form}
      // A press before the script is there never puts the code into the address.
      method="post"
      errors={confirm.errors}
      validationMode="onBlur"
      onFormSubmit={() => {
        if (!waiting) confirm.submit(code);
      }}
      className="gap-4"
    >
      <Field name="code">
        <FieldLabel>{labels.code}</FieldLabel>
        <OTPField
          size="lg"
          required
          length={length}
          groups={[Math.ceil(length / 2), Math.floor(length / 2)]}
          autoSubmit
          // And not disabled: that would close the keyboard of a phone and lose the place.
          readOnly={confirm.pending}
          slotLabel={labels.digit}
          value={code}
          onValueChange={setCode}
        />
        {/* One place for the hint and for what went wrong, so that the button stays where it is. */}
        <div className="min-h-[3lh] text-sm [&:has([data-slot=field-error])_[data-slot=field-description]]:hidden">
          <FieldDescription>{labels.hint}</FieldDescription>
          {/* The browser has words of its own for too few digits. */}
          <FieldError {...(code.length < length && { children: labels.tooShort(length) })} />
        </div>
      </Field>
      {button(labels.turnOn, confirm.pending)}
    </Form>
  );

  const app = () => {
    if (uri === null) return null;
    const link = safeUrl(uri, { schemes: ["otpauth"], relative: false })?.href;
    const key = keyIn(uri);
    const open = (className: string) =>
      link && (
        <a href={link} className={cn(buttonVariants({ variant: "outline" }), wide, className)}>
          {labels.open}
        </a>
      );
    return (
      <div className="@container/setup">
        <div className="flex flex-col gap-6 @md/setup:flex-row @md/setup:gap-8">
          <div className="flex min-w-0 flex-col gap-3 @md/setup:w-48 @md/setup:shrink-0">
            {/* Nobody can scan the screen in their own hand, so a small one has the app first. */}
            {open("@md/setup:hidden")}
            <Button
              variant="link"
              aria-expanded={scans}
              aria-controls={pictureId}
              onClick={() => setScans(!scans)}
              className={cn(quiet, "@md/setup:hidden")}
            >
              {labels.scan}
            </Button>
            <div id={pictureId} className={cn("self-center", !scans && "@max-md/setup:hidden")}>
              <QrCode value={uri} label={labels.picture} size={192} />
            </div>
            {key && (
              <Field>
                <FieldLabel>{labels.key}</FieldLabel>
                <CopyField
                  value={key}
                  wrap
                  size="sm"
                  labels={labels.keyLabels}
                  className="font-mono"
                />
              </Field>
            )}
            {open("@max-md/setup:hidden")}
          </div>
          <div className="min-w-0 flex-1">{proof}</div>
        </div>
      </div>
    );
  };

  return (
    <>
      {!only && step !== "done" && (
        <Stepper
          readOnly
          size="sm"
          steps={["choose", "prove", "save"]}
          titles={{ choose: labels.choose, prove: labels.prove, save: labels.save }}
          value={step}
          label={labels.steps}
          labels={labels.progress}
        />
      )}
      <AuthHeader>
        {brand}
        <AuthTitle ref={heading} tabIndex={-1} id={titleId} render={<Heading />}>
          {head.title}
        </AuthTitle>
        {head.description && <AuthDescription>{head.description}</AuthDescription>}
      </AuthHeader>
      {step === "choose" && !only && days !== undefined && (
        <Callout tone={days > 3 ? "info" : "warning"} toneLabel={null} size="sm">
          {labels.required(days)}
        </Callout>
      )}
      <div className="flex flex-col gap-4 noscript:hidden">
        {step === "choose" &&
          (only ? (
            button(labels.makeCodes, make.pending, () => make.submit(null))
          ) : (
            <Form
              aria-label={labels.kind}
              onFormSubmit={() => {
                if (waiting) return;
                if (kind === "app") start.submit({ kind });
                else setStep("prove");
              }}
              className="gap-5"
            >
              <Field name="kind">
                <Fieldset
                  render={
                    <RadioGroup
                      value={kind}
                      onValueChange={(next) => {
                        start.reset();
                        setKind(next as TwoStepKind);
                      }}
                    />
                  }
                >
                  <FieldsetLegend>{labels.kind}</FieldsetLegend>
                  <ChoiceCardGroup columns={1}>
                    {kinds.map((one) => {
                      const Icon = icons[one];
                      return (
                        <RadioCard key={one} value={one} indicator="end">
                          {/* With large text on a phone the words need its room. */}
                          <ChoiceCardMedia className="@max-[16rem]/auth-page:hidden">
                            <Icon />
                          </ChoiceCardMedia>
                          <ChoiceCardTitle>{labels.kinds[one].name}</ChoiceCardTitle>
                          <ChoiceCardDescription>{labels.kinds[one].hint}</ChoiceCardDescription>
                        </RadioCard>
                      );
                    })}
                  </ChoiceCardGroup>
                </Fieldset>
              </Field>
              {button(labels.next, start.pending)}
            </Form>
          ))}
        {step === "prove" && kind === "app" && app()}
        {step === "prove" &&
          kind === "passkey" &&
          button(labels.make, keys.pending || make.pending, makeKey)}
        {step === "prove" && kind === "text" && phone === null && (
          <Form
            aria-label={labels.textTitle}
            method="post"
            validationMode="onBlur"
            onSubmitCapture={() => {
              pressed.current = true;
            }}
            onFormSubmit={({ phone }) => {
              if (!waiting) start.submit({ kind: "text", phone: String(phone) });
            }}
            className="gap-5"
          >
            <Field
              name="phone"
              validate={(value) => (pressed.current && !value ? labels.noPhone : null)}
            >
              <FieldLabel>{labels.phone}</FieldLabel>
              <PhoneInput
                aria-required
                defaultCountry={country}
                countryDisplay="code"
                autoComplete="tel"
                locale={locale}
                labels={labels.phoneLabels}
              />
              <FieldError />
            </Field>
            {button(labels.send, start.pending)}
          </Form>
        )}
        {step === "prove" && kind === "text" && phone !== null && (
          <>
            {proof}
            <AuthResend
              locale={locale}
              waits={waits}
              offlineMessage={labels.offline}
              send={async (signal) => {
                const answer = await (onStart ?? pretendToStart)(
                  { kind: "text", account, phone },
                  { signal },
                );
                if (!answer.ok) {
                  const retryAfter = secondsToWait(answer.retryAfter);
                  const message = answer.message ?? (retryAfter && labels.resend.tooMany);
                  return { ok: false, message: message || undefined, retryAfter };
                }
                // One that is being looked at may be right, and its answer has the recovery codes.
                if (!signal.aborted && !isChecking.current) {
                  confirm.reset();
                  setCode("");
                  setRound((last) => last + 1);
                }
                return { ok: true };
              }}
              labels={labels.resend}
            />
          </>
        )}
        {step === "prove" && (
          <Button
            variant="link"
            disabled={isSwitching}
            focusableWhenDisabled
            onClick={back}
            className={quiet}
          >
            {labels.other}
          </Button>
        )}
        {step === "save" && (
          <RecoveryCodes
            codes={codes}
            account={account}
            onFinish={finish}
            fileName={fileName}
            locale={locale}
            labels={labels}
          />
        )}
        {step === "done" && button(labels.next, false, () => !isSample && goOn())}
        {step === "choose" && cancelHref !== null && days !== 0 && (
          <a href={carry(cancelHref)} className={cn(buttonVariants({ variant: "link" }), quiet)}>
            {labels.cancel}
          </a>
        )}
      </div>
      <p className="hidden text-muted-foreground text-sm noscript:block">{labels.noScript}</p>
    </>
  );
}
