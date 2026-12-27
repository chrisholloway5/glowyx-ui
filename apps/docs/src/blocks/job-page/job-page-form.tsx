"use client";

import { cn } from "cn";
import {
  Alert,
  AlertActions,
  AlertDescription,
  AlertTitle,
  Button,
  EmailField,
  ErrorSummary,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldMark,
  FileUpload,
  Form,
  FormActions,
  Input,
  type MessageFormSend,
  MessageFormSent,
  StatusButton,
  Textarea,
  type UploadFile,
  useAnnounce,
  useConnection,
  useDraft,
  useHydrated,
  useIsomorphicLayoutEffect,
  useMessageForm,
  useRemembered,
} from "glowyx-ui";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import {
  type files as ourFiles,
  labels as ourLabels,
  type questions as ourQuestions,
} from "./job-page-data";
import { type Opening, useOpening } from "./job-page-parts";
import { dayOf, Filled, fill } from "./job-page-words";

/** What the function below answers, and by it alone people are told that nothing was sent. */
const sampleAnswer = { ok: true };

/**
 * Stands in for your server, and sends nothing. Put your own request here: `formData` has the fields and the
 * files, and an `id` that stays the same whenever somebody sends one application again, because no answer came.
 * Keep the last one of them.
 */
const send: MessageFormSend = async () => {
  await new Promise((done) => setTimeout(done, 900));
  return sampleAnswer;
};

/** After how many ms somebody may stop it, and after how many it ends by itself: more for large files. */
const SLOW = 8_000;
const patience = (bytes: number) => 30_000 + bytes / 30;

/** Not `randomUUID`, which a page without https doesn't have. */
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/** Whether a file is still there as it was chosen: somebody may have moved it, or gone on writing in it. */
const canRead = async ({ file }: UploadFile) => {
  try {
    await file?.slice(0, 1).arrayBuffer();
    return true;
  } catch {
    return false;
  }
};

const empty = { name: "", email: "", link: "", more: "", answers: {} as Record<string, string> };
type Values = typeof empty;

export interface JobPageFormProps extends Opening {
  /** Where the text can go by mail when sending fails. */
  contact: { name: string; email: string };
  questions: typeof ourQuestions;
  files: typeof ourFiles;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  labels?: Partial<typeof ourLabels> | undefined;
  locale: string;
  /**
   * Sends it. `formData` has the files too. Return `{ errors, message }` for what you refuse. What it throws
   * counts as no answer.
   */
  onSend?: MessageFormSend;
}

const links = "[&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4";

/** The end of the page: a form while one can apply, and nothing afterwards. */
export function JobPageForm(props: JobPageFormProps) {
  // What was written for one job never goes to another, where an app shows both in one place.
  return <Place key={props.job.id} {...props} />;
}

function Place(props: JobPageFormProps) {
  const labels = { ...ourLabels, ...props.labels };
  const { isOpen } = useOpening(props);
  // At midnight it doesn't vanish from under somebody's fingers.
  const [isBegun, setBegun] = useState(false);
  /** What this device remembers: the day somebody applied from it. No name, and nothing they wrote. */
  const applied = useRemembered(`job-page-${props.job.id}-applied`, {
    defaultValue: "",
    days: 180,
  });
  const [isAgain, setAgain] = useState(false);
  const [isSent, setSent] = useState(false);
  if (!isOpen && !isBegun) return null;

  const Heading = `h${props.headingLevel ?? 2}` as "h2";
  return (
    <div
      id="apply"
      className="mt-12 grid min-w-0 scroll-mt-[max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))] grid-cols-1 gap-x-8 gap-y-8 border-foreground border-t pt-8 @5xl/section:mt-20 @5xl/section:grid-cols-[minmax(0,calc(41.667%-1.167rem))_minmax(0,1fr)] print:hidden"
    >
      <div className="min-w-0">
        <Heading className="text-balance font-semibold text-3xl/tight tracking-tight @5xl/section:text-4xl/tight">
          {labels.formTitle}
        </Heading>
        {/* Afterwards the answer says it. */}
        {!isSent && (
          <>
            <p className="mt-4 max-w-[48ch] text-pretty">{labels.promise}</p>
            <p className="mt-3 max-w-[48ch] text-pretty text-muted-foreground">{labels.notAsked}</p>
          </>
        )}
      </div>
      {/* A form somebody has begun stays, also when the note comes from another tab or a moment before the answer. */}
      {applied.known && applied.value && !isAgain && !isBegun ? (
        <div className="min-w-0 self-start">
          <p className="font-medium text-lg">
            {fill(labels.before, { date: dayOf(applied.value, props.locale) })}
          </p>
          <p className="mt-1 max-w-[52ch] text-pretty text-muted-foreground">{labels.beforeText}</p>
          <Button variant="outline" className="mt-5" onClick={() => setAgain(true)}>
            {labels.again}
          </Button>
        </div>
      ) : (
        <Application
          {...props}
          isLate={!isOpen}
          isAgain={isAgain}
          onBegin={() => setBegun(true)}
          onSent={() => {
            applied.setValue(today());
            setSent(true);
          }}
        />
      )}
    </div>
  );
}

// Physical sides: text-right. An address reads from the left on every page, but stands at the page's start.

function Application({
  job,
  contact,
  questions,
  files: fileRules,
  headingLevel = 2,
  labels: ownLabels,
  locale,
  onSend = send,
  isLate,
  isAgain,
  onBegin,
  onSent,
}: JobPageFormProps & {
  isLate: boolean;
  isAgain: boolean;
  onBegin: () => void;
  onSent: () => void;
}) {
  const labels = { ...ourLabels, ...ownLabels };
  const [values, setValues] = useState<Values>(empty);
  const [files, setFiles] = useState<readonly UploadFile[]>([]);
  const set = (change: Partial<Values>) => {
    onBegin();
    setValues((last) => ({ ...last, ...change }));
  };

  /** What is still wrong, by the names of the fields. */
  const faultsOf = (given: Values): Record<string, string> => {
    const email = given.email.trim();
    const link = given.link.trim();
    const all: [string, string | false][] = [
      ["name", !given.name.trim() && labels.noName],
      // Whether it is one, the field says itself.
      ["email", !email && labels.noEmail],
      ["link", link !== "" && !/^\S+\.\S+$/.test(link) && labels.wrongLink],
      ...questions.map(({ id }): [string, string | false] => [
        id,
        !given.answers[id]?.trim() && labels.noAnswer,
      ]),
    ];
    return Object.fromEntries(all.filter((each): each is [string, string] => Boolean(each[1])));
  };
  const faultAt = (name: string) => faultsOf(values)[name] ?? null;

  const draft = useDraft({
    key: `job-page-${job.id}`,
    values,
    maxAgeDays: 14,
    omit: ["name", "email", "link"],
  });
  const [id] = useState(newId);
  const [sent, setSent] = useState({ email: "", files: [] as string[], isSample: false });
  const [isSlow, setSlow] = useState(false);
  const stop = useRef<(() => void) | null>(null);
  const button = useRef<HTMLButtonElement>(null);

  /** What your server answers, or an error where it doesn't in time. */
  const ask = async (all: Record<string, string>, formData: FormData, signal: AbortSignal) => {
    const own = new AbortController();
    const end = () => own.abort();
    stop.current = end;
    signal.addEventListener("abort", end);
    const slow = setTimeout(() => setSlow(true), SLOW);
    const last = setTimeout(end, patience(files.reduce((sum, { size = 0 }) => sum + size, 0)));
    try {
      return await Promise.race([
        Promise.resolve(onSend(all, { signal: own.signal, formData })),
        new Promise<never>((_, fail) =>
          own.signal.addEventListener("abort", () => fail(new Error("No answer came in time"))),
        ),
      ]);
    } finally {
      clearTimeout(slow);
      clearTimeout(last);
      signal.removeEventListener("abort", end);
      setSlow(false);
    }
  };

  const form = useMessageForm(
    async (_, { signal }) => {
      // Nothing has left the page in these two cases, so that much is sure.
      if (!navigator.onLine) return { ok: false, message: labels.failed };
      const isThere = await Promise.all(files.map(canRead));
      if (isThere.includes(false)) {
        setFiles((last) =>
          last.map((one) =>
            files.some(({ id: other }, index) => other === one.id && !isThere[index])
              ? { ...one, status: "error", error: labels.goneFile }
              : one,
          ),
        );
        return { ok: false, message: labels.goneFiles };
      }
      const { answers, ...rest } = values;
      const all = { id, job: job.id, ...rest, email: rest.email.trim(), ...answers };
      const formData = new FormData();
      for (const [name, value] of Object.entries(all)) formData.append(name, value);
      for (const { file } of files) if (file) formData.append("files", file);
      const answer = await ask(all, formData, signal);
      setSent({
        email: all.email,
        files: files.map(({ name }) => name),
        isSample: answer === sampleAnswer,
      });
      // A no without a reason.
      if (answer?.ok === false && !answer.message && !answer.errors)
        return { ok: false, message: labels.failed };
      return answer;
    },
    {
      failedMessage: labels.unsure,
      onSent: () => {
        draft.clear();
        onSent();
      },
    },
  );
  const { status, message: problem } = form;

  const root = useRef<HTMLDivElement>(null);
  const fieldOf = (name: string) =>
    root.current?.querySelector<HTMLInputElement>(`[name="${CSS.escape(name)}"]`);
  const focusFirst = (name = "name") => fieldOf(name)?.focus();
  // What somebody wrote before React was there stands in the fields, and React doesn't know of it.
  useIsomorphicLayoutEffect(() => {
    const early = (name: string) => fieldOf(name)?.value ?? "";
    const written: Values = {
      name: early("name"),
      email: early("email"),
      link: early("link"),
      more: early("more"),
      answers: Object.fromEntries(questions.map(({ id }) => [id, early(id)])),
    };
    const { answers, ...rest } = written;
    if ([...Object.values(rest), ...Object.values(answers)].some(Boolean)) set(written);
  }, []);
  useEffect(() => {
    if (isAgain) root.current?.querySelector<HTMLElement>("input")?.focus();
  }, [isAgain]);

  const isAwake = useHydrated();
  const isOffline = useConnection().status === "offline";
  const { announce, region } = useAnnounce();
  const isPending = status === "pending";
  const news = isPending
    ? isSlow
      ? labels.slow
      : labels.sending
    : isOffline
      ? labels.offline
      : "";
  useEffect(() => announce(news), [news, announce]);
  const filesId = useId();

  if (status === "done") {
    return (
      <div className="min-w-0">
        <MessageFormSent
          // Nobody answers what was never sent.
          email={sent.isSample ? undefined : sent.email}
          reply={sent.isSample ? undefined : labels.promise}
          focusOnMount
          headingLevel={Math.min(headingLevel + 1, 6) as 3}
          labels={{
            sent: sent.isSample ? labels.sampleSent : labels.sent,
            answer: (email: ReactNode) => (
              <Filled sentence={labels.answer} name="email">
                {email}
              </Filled>
            ),
          }}
        >
          {sent.files.length > 0 && (
            <p className="wrap-anywhere">
              {fill(labels.sentFiles, { names: sent.files.join(", ") })}
            </p>
          )}
          {sent.isSample && (
            <p className="text-muted-foreground">
              Your own request belongs in the function <code>send</code> in{" "}
              <code className="wrap-anywhere">job-page-form.tsx</code>. This note goes with the
              sample.
            </p>
          )}
        </MessageFormSent>
      </div>
    );
  }

  const optional = <FieldMark label={labels.optional} className="ms-0" />;
  /** What was answered, as an email has it. */
  const written = [
    [labels.name, values.name],
    [labels.email, values.email],
    [labels.link, values.link],
    ...questions.map(({ id, label }) => [label, values.answers[id] ?? ""] as const),
    [labels.more, values.more],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]?.trim()));

  return (
    <div ref={root} className="wrap-anywhere min-w-0">
      <noscript>
        <p className={links}>
          {labels.noScript} <a href={`mailto:${contact.email}`}>{contact.email}</a>
        </p>
      </noscript>
      <Form
        aria-label={labels.send}
        method="post"
        // Until the script is there, the browser says what is missing.
        noValidate={isAwake}
        errors={form.errors}
        onFormSubmit={(_, details) => form.submit(values, details)}
        className="gap-8 noscript:hidden"
      >
        <ErrorSummary
          title={labels.check}
          renderMessage={({ label, message }) =>
            label && message === labels.noAnswer
              ? fill(labels.noAnswerTo, { question: label })
              : message
          }
          className="scroll-mt-24"
        />
        {isLate && (
          <Alert role="status" variant="warning" appearance="soft">
            {labels.late}
          </Alert>
        )}
        {draft.found && (
          <Alert role="status" appearance="soft">
            <AlertTitle>{labels.draft}</AlertTitle>
            <AlertDescription>
              {fill(labels.draftSince, {
                date: new Intl.DateTimeFormat(locale, {
                  dateStyle: "long",
                  timeStyle: "short",
                }).format(draft.found.savedAt),
              })}
            </AlertDescription>
            <AlertActions>
              <Button
                size="sm"
                onClick={() => {
                  // What they have typed since stays, as the draft has no name and no address.
                  const { answers, more } = { ...empty, ...draft.restore() };
                  set({ answers, more });
                  focusFirst();
                }}
              >
                {labels.goOn}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  draft.discard();
                  focusFirst();
                }}
              >
                {labels.anew}
              </Button>
            </AlertActions>
          </Alert>
        )}

        <div className="grid grid-cols-1 gap-6 @2xl/section:grid-cols-2 @2xl/section:gap-x-4">
          <Field name="name" validate={() => faultAt("name")}>
            <FieldLabel>{labels.name}</FieldLabel>
            <FieldDescription>{labels.nameHint}</FieldDescription>
            <Input
              required
              autoComplete="name"
              value={values.name}
              onValueChange={(name) => set({ name })}
            />
            <FieldError />
          </Field>
          <Field name="email" validate={() => faultAt("email")}>
            <FieldLabel>{labels.email}</FieldLabel>
            <FieldDescription>{labels.emailHint}</FieldDescription>
            {/* It asks about "gmial.com", as whoever makes that slip would never hear from you. */}
            <EmailField
              required
              className="rtl:*:data-[slot=email-field-input]:text-right"
              value={values.email}
              onValueChange={(email) => set({ email })}
              suggestionText={(email) => (
                <Filled sentence={labels.suggestion} name="email">
                  {email}
                </Filled>
              )}
              labels={{
                invalid: labels.wrongEmail,
                use: (email) => fill(labels.useEmail, { email }),
                keep: (email) => fill(labels.keepEmail, { email }),
              }}
            />
            <FieldError />
          </Field>
        </div>

        {fileRules && (
          // No Field, which would hold the form back for a file that wasn't taken.
          <div className="flex min-w-0 flex-col gap-2">
            <p id={filesId} className="font-medium text-sm">
              {labels.files}
            </p>
            <FileUpload
              aria-labelledby={filesId}
              {...fileRules}
              multiple={fileRules.maxFiles > 1}
              value={files}
              onValueChange={(chosen) => {
                onBegin();
                setFiles(chosen);
              }}
              form=""
              locale={locale}
              labels={labels.upload}
            />
          </div>
        )}
        <Field name="link" validate={() => faultAt("link")}>
          <FieldLabel>{labels.link}</FieldLabel>
          <FieldDescription>{labels.linkHint}</FieldDescription>
          <Input
            inputMode="url"
            autoComplete="url"
            dir="ltr"
            className="rtl:text-right"
            value={values.link}
            onValueChange={(link) => set({ link })}
          />
          <FieldError />
        </Field>

        {questions.map(({ id, label, hint, isShort }) => {
          const answer = {
            required: true,
            value: values.answers[id] ?? "",
            onValueChange: (text: string) => set({ answers: { ...values.answers, [id]: text } }),
          };
          return (
            <Field key={id} name={id} validate={() => faultAt(id)}>
              <FieldLabel>{label}</FieldLabel>
              {hint && <FieldDescription>{hint}</FieldDescription>}
              {isShort ? (
                <Input {...answer} />
              ) : (
                <Textarea {...answer} autoGrow rows={3} className="max-h-[60svh]" />
              )}
              <FieldError />
            </Field>
          );
        })}
        <Field name="more">
          <FieldLabel>
            <span className="min-w-0">
              {labels.more} {optional}
            </span>
          </FieldLabel>
          <FieldDescription>{labels.moreHint}</FieldDescription>
          <Textarea
            autoGrow
            rows={3}
            className="max-h-[60svh]"
            value={values.more}
            onValueChange={(more) => set({ more })}
          />
          <FieldError />
        </Field>

        <div className="flex min-w-0 flex-col gap-4">
          {isOffline && !problem && (
            <Alert role="none" variant="warning" appearance="soft" size="sm">
              {labels.offline}
            </Alert>
          )}
          {problem && (
            <Alert variant="error" appearance="soft" size="sm" className={links}>
              <p>{problem}</p>
              <p>
                <Filled sentence={labels.mail} name="email">
                  <a
                    href={mailOf(
                      contact.email,
                      fill(labels.subject, { title: job.title }),
                      written,
                      labels.cut,
                    )}
                  >
                    {contact.email}
                  </a>
                </Filled>
              </p>
            </Alert>
          )}
          <FormActions>
            <StatusButton
              ref={button}
              type="submit"
              size="lg"
              status={isPending ? "pending" : "idle"}
            >
              {labels.send}
            </StatusButton>
            <p className="min-w-0 flex-1 basis-56 text-pretty text-muted-foreground text-sm max-sm:basis-auto">
              {labels.privacy}
            </p>
          </FormActions>
          {isSlow && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <p className="min-w-0">{labels.slow}</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  button.current?.focus();
                  stop.current?.();
                }}
              >
                {labels.stop}
              </Button>
            </div>
          )}
          {/* It has its room from the start, and speaks only once something is kept. */}
          <p className={cn("text-muted-foreground text-xs", draft.savedAt === null && "invisible")}>
            {labels.kept}
          </p>
          {region}
        </div>
      </Form>
    </div>
  );
}

/** Today by the visitor's own calendar, as `2026-12-26`. */
function today(): string {
  const now = new Date();
  const two = (part: number) => String(part).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** Longer addresses are cut by some mail programs, and by Windows. */
const LONGEST = 1900;

/** Text in an address, with the line ends of emails. Half of an emoji can't be written into one. */
const encode = (text: string) =>
  encodeURIComponent(text.replace(/[\ud800-\udfff]/gu, "\ufffd").replace(/\r?\n/g, "\r\n"));

/** A link that opens the visitor's mail program with what they wrote. */
function mailOf(
  to: string,
  subject: string,
  written: readonly (readonly [string, string])[],
  cut: string,
): string {
  const body = written.map(([question, answer]) => `${question}\n${answer}`).join("\n\n");
  const start = `mailto:${to}?subject=${encode(subject)}&body=`;
  const whole = encode(body);
  if (start.length + whole.length <= LONGEST) return start + whole;
  const end = encode(`\n\n${cut}`);
  let kept = "";
  for (const letter of body) {
    const next = kept + encode(letter);
    if (start.length + next.length + end.length > LONGEST) break;
    kept = next;
  }
  return start + kept + end;
}
