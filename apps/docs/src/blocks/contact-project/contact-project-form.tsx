"use client";

import { cn } from "cn";
import {
  Alert,
  AlertActions,
  AlertDescription,
  AlertTitle,
  Button,
  ChoiceChip,
  ChoiceChips,
  DescriptionList,
  ErrorSummary,
  Field,
  FieldDescription,
  FieldError,
  FieldItem,
  FieldLabel,
  FieldMark,
  Fieldset,
  FieldsetLegend,
  FileUpload,
  type FileUploadTask,
  Form,
  FormActions,
  formatDate,
  formatMoney,
  Input,
  type MessageFormSend,
  MessageFormSent,
  NativeSelect,
  RadioGroup,
  RadioGroupItem,
  StatusButton,
  Textarea,
  type UploadFile,
  useAnnounce,
  useConnection,
  useDraft,
  useHydrated,
  useMessageForm,
  usePrint,
} from "glowyx-ui";
import { CheckIcon, PrinterIcon } from "lucide-react";
import { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { labels as ourLabels, type ProjectService, type ProjectTime } from "./contact-project-data";

/**
 * Stands in for your server, and sends nothing. Put your own request here, and take the note on the sample out
 * below: it says so to everybody who tries the form.
 */
const send: MessageFormSend = async () => {
  await new Promise((done) => setTimeout(done, 900));
  if (!navigator.onLine) throw new TypeError("No connection");
};

/** Stands in for it as well, and keeps no file. Return what your server calls the file: that is sent. */
const store = ({ file, signal, onProgress }: FileUploadTask) =>
  new Promise<string>((resolve, reject) => {
    let percent = 0;
    const timer = setInterval(() => {
      percent += 10;
      onProgress(percent);
      if (percent < 100 && navigator.onLine) return;
      clearInterval(timer);
      if (navigator.onLine) resolve(file.name);
      else reject(new TypeError("No connection"));
    }, 150);
    signal.addEventListener("abort", () => clearInterval(timer));
  });

const empty = {
  services: [] as string[],
  when: "",
  month: "",
  budget: "",
  message: "",
  name: "",
  email: "",
  firm: "",
};
type Values = typeof empty;

export interface ContactProjectFormProps {
  services: readonly ProjectService[];
  times: readonly ProjectTime[];
  budget: { currency: string; steps: readonly number[] } | null;
  files: { accept: string; maxSize: number; maxFiles: number } | null;
  reply?: ReactNode;
  privacy?: ReactNode;
  /** Who gets it: the name stands on the printed summary. */
  to?: string | undefined;
  /** Where the text can go by mail when sending fails. */
  mailTo?: string | undefined;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  labels?: Partial<typeof ourLabels> | undefined;
  locale: string;
  /** Sends it, with `files` as what `upload` gave for each. Return `{ errors, message }` for what you refuse. */
  onSend?: MessageFormSend;
  /** Takes one file at a time, while people go on writing. */
  upload?: (task: FileUploadTask) => Promise<string>;
}

/** The form of the section: the one part of it that runs in the browser. */
export function ContactProjectForm(props: ContactProjectFormProps) {
  // "Send another" brings a new form, whose fields nobody has got wrong yet.
  const [round, setRound] = useState(0);
  return (
    <Enquiry key={round} {...props} isAnother={round > 0} onAgain={() => setRound(round + 1)} />
  );
}

// Physical sides: text-right. An email address reads from the left on every page, but stands at the page's start.

/** Everything in the phone's sticky line's way stops below it, also when the keys go backwards. */
const belowTheLine =
  "@max-2xl/section:[&_:is(input,textarea,button,a,[role=radio],[role=checkbox],[data-slot=field])]:scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+5rem)]";

const links = "[&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4";

function Enquiry({
  services,
  times,
  budget,
  files: fileRules,
  reply,
  privacy,
  to = "",
  mailTo,
  headingLevel = 3,
  labels: ownLabels,
  locale,
  onSend = send,
  upload = store,
  isAnother,
  onAgain,
}: ContactProjectFormProps & { isAnother: boolean; onAgain: () => void }) {
  const labels = { ...ourLabels, ...ownLabels };
  const [values, setValues] = useState<Values>(empty);
  const set = (change: Partial<Values>) => setValues((last) => ({ ...last, ...change }));

  const asksMonth = (when: string) => times.some((time) => time.asksMonth && time.value === when);
  const sums = budgetAnswers(budget, labels, locale);

  /** What is still wrong, by the names of the fields. */
  const faultsOf = (given: Values): Record<string, string> => {
    const email = given.email.trim();
    const all: [string, string | false][] = [
      ["services", services.length > 0 && given.services.length === 0 && labels.noServices],
      ["month", asksMonth(given.when) && !given.month && labels.noMonth],
      ["message", !given.message.trim() && labels.noMessage],
      ["name", !given.name.trim() && labels.noName],
      ["email", !email ? labels.noEmail : !/^\S+@\S+$/.test(email) && labels.wrongEmail],
    ];
    return Object.fromEntries(all.filter((each): each is [string, string] => Boolean(each[1])));
  };
  const faultAt = (name: string) => faultsOf(values)[name] ?? null;

  const [files, setFiles] = useState<readonly UploadFile[]>([]);
  const isUploading = files.some(({ status = "ready" }) => /^(ready|uploading)$/.test(status));
  const now = useRef({ values, files, isUploading });
  /** Who waits for the last file. */
  const waiting = useRef<(() => void)[]>([]);
  useLayoutEffect(() => {
    now.current = { values, files, isUploading };
    if (!isUploading) for (const go of waiting.current.splice(0)) go();
  }, [values, files, isUploading]);

  const draft = useDraft({
    key: "contact-project",
    values,
    maxAgeDays: 7,
    omit: ["name", "email", "firm"],
  });

  const [sent, setSent] = useState({
    values,
    files: [] as string[],
    lost: [] as string[],
    at: "",
  });
  const form = useMessageForm(
    async (_, { signal }) => {
      if (now.current.isUploading) {
        await new Promise<void>((go) => {
          waiting.current.push(go);
        });
        // Meanwhile people may have mended something, or have left it half done.
        const errors = faultsOf(now.current.values);
        if (Object.keys(errors).length > 0) return { errors };
      }
      const { month, email, ...rest } = now.current.values;
      const values = { ...rest, email: email.trim(), month: asksMonth(rest.when) ? month : "" };
      // One that failed holds nothing back: the answer names it.
      const [arrived, lost] = [true, false].map((isThere) =>
        now.current.files.filter(({ status }) => (status === "done") === isThere),
      ) as [UploadFile[], UploadFile[]];
      const names = (list: UploadFile[]) => list.map(({ name }) => name);
      setSent({ values, files: names(arrived), lost: names(lost), at: today() });
      const all = { ...values, files: arrived.map(({ value }) => value) };
      return onSend(all, { signal, formData: dataOf(all) });
    },
    { failedMessage: labels.failed, onSent: draft.clear },
  );
  const { status, message: problem } = form;

  /** What was answered, as people read it: for the answer, for paper and for an email. */
  const facts = (given: Values): [string, string][] => {
    const time = times.find(({ value }) => value === given.when);
    const all: [string, string | undefined][] = [
      [
        labels.need,
        services
          .filter(({ value }) => given.services.includes(value))
          .map(({ label }) => label)
          .join(", "),
      ],
      [
        labels.when,
        asksMonth(given.when) && given.month
          ? formatDate(given.month, { locale, dateStyle: "long" })
          : time?.label,
      ],
      [labels.budget, sums.find(({ value }) => value === given.budget)?.label],
      [labels.name, given.name],
      [labels.email, given.email],
      [labels.firm, given.firm],
      [labels.message, given.message],
    ];
    return all.filter((fact): fact is [string, string] => Boolean(fact[1]?.trim()));
  };

  const filesId = useId();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isAnother) focusPart(root.current, 0);
  }, [isAnother]);

  const isAwake = useHydrated();
  const isOffline = useConnection().status === "offline";
  const { announce, region } = useAnnounce();
  const isPending = status === "pending";
  const news = isPending ? labels.sending : isOffline ? labels.offline : "";
  useEffect(() => announce(news), [news, announce]);

  const hasTerms = times.length > 0 || sums.length > 0;
  /** Which parts are there, and whether each has all its answers. */
  const partsOf = (given: Values): boolean[] => {
    const time = times.find(({ value }) => value === given.when);
    return [
      ...(services.length > 0 ? [given.services.length > 0] : []),
      ...(hasTerms
        ? [
            (times.length === 0 ||
              (Boolean(time) && (!asksMonth(given.when) || Boolean(given.month)))) &&
              (sums.length === 0 || Boolean(given.budget)),
          ]
        : []),
      Boolean(given.message.trim()),
      Boolean(given.name.trim()) && /\S@\S/.test(given.email),
    ];
  };
  // It changes when a part is left, and not under people's fingers.
  const [filled, setFilled] = useState(() => partsOf(empty));

  if (status === "done") {
    return (
      <Answer
        email={sent.values.email}
        facts={[
          ...facts(sent.values),
          ...(sent.files.length > 0
            ? [[labels.sentFiles, sent.files.join(", ")] as [string, string]]
            : []),
        ]}
        lost={sent.lost}
        at={formatDate(sent.at, { locale, dateStyle: "long" })}
        title={labels.summary(to)}
        reply={reply}
        headingLevel={headingLevel}
        labels={labels}
        onAgain={onAgain}
      />
    );
  }

  /** The parts that are there, in the order of `partsOf`. */
  const names: readonly PartName[] = [
    ...(services.length > 0 ? (["need"] as const) : []),
    ...(hasTerms ? (["terms"] as const) : []),
    "about",
    "you",
  ];
  const part = (name: PartName) => ({
    title: labels[name],
    isFilled: filled[names.indexOf(name)] ?? false,
    headingLevel,
    onLeave: () => setFilled(partsOf(values)),
  });
  const optional = <FieldMark label={labels.optional} className="ms-0" />;
  const count = filled.filter(Boolean).length;

  return (
    <div ref={root} className={cn("wrap-anywhere relative min-w-0", belowTheLine)}>
      <noscript>
        <p className={cn("mb-8 rounded-lg border border-border p-4 text-sm", links)}>
          {labels.noScript} {mailTo && <a href={`mailto:${mailTo}`}>{mailTo}</a>}
        </p>
      </noscript>
      <div className="sticky top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))] z-10 mb-8 bg-(--glowyx-section-ground,var(--background)) py-3 @2xl/section:hidden">
        <p className="text-sm tabular-nums">
          <bdi>{labels.progress(count, filled.length)}</bdi>
        </p>
        <div aria-hidden="true" className="mt-2 flex gap-1">
          {filled.map((isFilled, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: the parts keep their places
              key={i}
              className={cn(
                "h-1 flex-1 rounded-full bg-muted forced-colors:border",
                isFilled && "bg-primary forced-colors:bg-[Highlight]",
              )}
            />
          ))}
        </div>
      </div>
      <Form
        aria-label={labels.send}
        method="post"
        // Until the script is there, the browser says what is missing.
        noValidate={isAwake}
        errors={form.errors}
        onFormSubmit={(_, details) => form.submit(values, details)}
        className="gap-10"
      >
        <ErrorSummary
          title={labels.check}
          renderMessage={({ message }) => message}
          className="scroll-mt-24"
        />
        {draft.found && (
          <Alert role="status" appearance="soft">
            <AlertTitle>{labels.draft}</AlertTitle>
            <AlertDescription>
              {labels.draftSince(
                new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short" }).format(
                  draft.found.savedAt,
                ),
              )}
            </AlertDescription>
            <AlertActions>
              <Button
                size="sm"
                onClick={() => {
                  const kept = { ...empty, ...draft.restore() };
                  // What could be chosen last week may be gone.
                  const isThere = (list: readonly { value: string }[]) => (chosen: string) =>
                    list.some(({ value }) => value === chosen);
                  kept.services = kept.services.filter(isThere(services));
                  if (!isThere(times)(kept.when)) kept.when = "";
                  if (!isThere(sums)(kept.budget)) kept.budget = "";
                  if (!comingMonths().includes(kept.month)) kept.month = "";
                  const parts = partsOf(kept);
                  setValues(kept);
                  setFilled(parts);
                  focusPart(root.current, Math.max(parts.indexOf(false), 0));
                }}
              >
                {labels.goOn}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  draft.discard();
                  focusPart(root.current, 0);
                }}
              >
                {labels.anew}
              </Button>
            </AlertActions>
          </Alert>
        )}

        {services.length > 0 && (
          <Part {...part("need")}>
            <Field name="services" validate={() => faultAt("services")}>
              <FieldLabel className="text-muted-foreground">{labels.services}</FieldLabel>
              <ChoiceChips
                multiple
                required
                size="lg"
                value={values.services}
                onValueChange={(chosen) => set({ services: chosen })}
                locale={locale}
              >
                {services.map(({ value, label, icon }) => (
                  <ChoiceChip key={value} value={value} icon={icon}>
                    {label}
                  </ChoiceChip>
                ))}
              </ChoiceChips>
              <FieldError />
            </Field>
          </Part>
        )}

        {hasTerms && (
          <Part {...part("terms")}>
            <div className="grid grid-cols-1 gap-8 @2xl/section:grid-cols-2">
              {times.length > 0 && (
                <div className="flex min-w-0 flex-col gap-4">
                  <Answers
                    name="when"
                    legend={labels.when}
                    options={times}
                    value={values.when}
                    onChange={(when) => set({ when })}
                  />
                  {asksMonth(values.when) && (
                    <Field name="month" className="ps-6" validate={() => faultAt("month")}>
                      <FieldLabel>{labels.month}</FieldLabel>
                      <NativeSelect
                        required
                        placeholder={labels.chooseMonth}
                        value={values.month}
                        onValueChange={(month) => set({ month })}
                      >
                        {comingMonths().map((month) => (
                          <option key={month} value={month}>
                            {formatDate(month, { locale, dateStyle: "long" })}
                          </option>
                        ))}
                      </NativeSelect>
                      <FieldError />
                    </Field>
                  )}
                </div>
              )}
              {sums.length > 0 && (
                <Answers
                  name="budget"
                  legend={labels.budget}
                  hint={labels.budgetHint}
                  options={sums}
                  value={values.budget}
                  onChange={(chosen) => set({ budget: chosen })}
                />
              )}
            </div>
          </Part>
        )}

        <Part {...part("about")}>
          <Field name="message" validate={() => faultAt("message")}>
            <FieldLabel>{labels.message}</FieldLabel>
            <FieldDescription>{labels.messageHint}</FieldDescription>
            <Textarea
              required
              autoGrow
              rows={6}
              className="max-h-[60svh] min-h-36"
              value={values.message}
              onValueChange={(message) => set({ message })}
              // A browser only brings the cursor into view, which may then stand under the phone's line.
              onFocus={({ currentTarget }) => {
                currentTarget.scrollIntoView({ block: "nearest" });
              }}
            />
            <FieldError />
          </Field>
          {fileRules && (
            // No Field, which would hold the form back while a file is on its way, or has failed.
            <div className="flex min-w-0 flex-col gap-2">
              <p id={filesId} className="font-medium text-sm">
                {labels.files} {optional}
              </p>
              <FileUpload
                aria-labelledby={filesId}
                {...fileRules}
                multiple
                upload={upload}
                value={files}
                onValueChange={setFiles}
                form=""
                locale={locale}
                labels={labels.upload}
              />
            </div>
          )}
        </Part>

        <Part {...part("you")}>
          <div className="grid grid-cols-1 gap-6 @2xl/section:grid-cols-2 @2xl/section:gap-x-4">
            <Field name="name" validate={() => faultAt("name")}>
              <FieldLabel>{labels.name}</FieldLabel>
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
              <Input
                required
                type="email"
                autoComplete="email"
                dir="ltr"
                className="rtl:text-right"
                value={values.email}
                onValueChange={(email) => set({ email })}
              />
              <FieldError />
            </Field>
            <Field name="firm" className="@2xl/section:col-span-full">
              <FieldLabel>
                <span className="min-w-0">
                  {labels.firm} {optional}
                </span>
              </FieldLabel>
              <Input
                autoComplete="organization"
                value={values.firm}
                onValueChange={(firm) => set({ firm })}
              />
              <FieldError />
            </Field>
          </div>
        </Part>

        <div className="flex min-w-0 flex-col gap-4 border-border border-t pt-8">
          {isOffline && !problem && (
            <Alert role="none" variant="warning" appearance="soft" size="sm">
              {labels.offline}
            </Alert>
          )}
          {problem && (
            <Alert variant="error" appearance="soft" size="sm" className={links}>
              <p>{problem}</p>
              {mailTo && (
                <p>
                  {labels.mail(
                    <a href={mailOf(mailTo, labels.summary(to), facts(values), labels.cut)}>
                      {mailTo}
                    </a>,
                  )}
                </p>
              )}
            </Alert>
          )}
          <FormActions>
            <StatusButton type="submit" size="lg" status={isPending ? "pending" : "idle"}>
              {labels.send}
            </StatusButton>
            {(reply || privacy) && (
              <p
                className={cn(
                  "min-w-0 flex-1 basis-56 text-pretty text-muted-foreground text-sm max-sm:basis-auto",
                  links,
                )}
              >
                {isPending && isUploading ? (
                  labels.waiting
                ) : (
                  <>
                    {reply} {privacy}
                  </>
                )}
              </p>
            )}
          </FormActions>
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

type PartName = "need" | "terms" | "about" | "you";

/** Puts the focus on the first question of a part. */
function focusPart(root: HTMLElement | null, part: number) {
  const box = root?.querySelectorAll("[data-part]").item(part);
  box?.querySelector<HTMLElement>("[tabindex='0'],input:not([aria-hidden]),textarea")?.focus();
}

/** Today by the visitor's own calendar, as `2026-12-26`. */
function today(): string {
  const now = new Date();
  const two = (part: number) => String(part).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** This month and those of the next two years, as `2027-03`. What is further off fits into the message. */
function comingMonths(): string[] {
  const [year = 0, month = 0] = today().split("-").map(Number);
  return Array.from({ length: 25 }, (_, i) => {
    const at = month - 1 + i;
    return `${year + Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, "0")}`;
  });
}

/** The steps of a budget as answers, with "I don't know yet" as one like the others. */
function budgetAnswers(
  budget: ContactProjectFormProps["budget"],
  labels: typeof ourLabels,
  locale: string,
): { value: string; label: string }[] {
  if (!budget || budget.steps.length === 0) return [];
  const { currency, steps } = budget;
  const sum = (amount: number) => formatMoney(amount, { currency, locale, trimZeros: true });
  return [
    ...[...steps, Number.POSITIVE_INFINITY].map((to, i) => {
      const from = steps[i - 1];
      return {
        value: `${from ?? 0}-${Number.isFinite(to) ? to : ""}`,
        label:
          from === undefined
            ? labels.upTo(sum(to))
            : Number.isFinite(to)
              ? labels.between(sum(from), sum(to))
              : labels.over(sum(from)),
      };
    }),
    { value: "unknown", label: labels.unknown },
  ];
}

/** As a form would send it, for a server that takes one. */
function dataOf(values: Record<string, unknown>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) {
    for (const one of Array.isArray(value) ? value : [value]) data.append(name, String(one));
  }
  return data;
}

/** Longer addresses are cut by some mail programs, and by Windows. */
const LONGEST = 1900;

/** Text in an address, with the line ends of emails. Half of an emoji can't be written into one. */
const encode = (text: string) =>
  encodeURIComponent(text.replace(/[\ud800-\udfff]/gu, "\ufffd").replace(/\r?\n/g, "\r\n"));

/** A link that opens the visitor's mail program with what they wrote. */
function mailOf(to: string, subject: string, facts: [string, string][], cut: string): string {
  const body = facts.map(([term, value]) => `${term}\n${value}`).join("\n\n");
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

/** One part of the form: a group with its heading, and a tick once all in it is answered. */
function Part({
  title,
  isFilled,
  headingLevel,
  onLeave,
  children,
}: {
  title: string;
  isFilled: boolean;
  headingLevel: 2 | 3 | 4 | 5 | 6;
  onLeave: () => void;
  children: ReactNode;
}) {
  const Heading = `h${headingLevel}` as "h3";
  return (
    <Fieldset
      data-part=""
      className="gap-6 [&:not(:first-of-type)]:border-border [&:not(:first-of-type)]:border-t [&:not(:first-of-type)]:pt-8"
      onBlur={({ currentTarget, relatedTarget }) => {
        if (!currentTarget.contains(relatedTarget)) onLeave();
      }}
    >
      <FieldsetLegend
        render={<Heading />}
        className="flex items-center justify-between gap-3 font-semibold text-lg leading-snug tracking-tight"
      >
        <span className="wrap-anywhere min-w-0">{title}</span>
        <CheckIcon
          aria-hidden
          className={cn(
            "size-5 shrink-0 text-success transition-opacity motion-reduce:transition-none",
            !isFilled && "opacity-0",
          )}
        />
      </FieldsetLegend>
      {children}
    </Fieldset>
  );
}

/** One question with a few answers below each other. Nobody has to answer it. */
function Answers({
  name,
  legend,
  hint,
  options,
  value,
  onChange,
}: {
  name: string;
  legend: string;
  hint?: string;
  options: readonly { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field name={name} className="min-w-0">
      <Fieldset
        render={<RadioGroup value={value} onValueChange={(chosen) => onChange(String(chosen))} />}
        className="gap-0"
      >
        <FieldsetLegend className="mb-1">{legend}</FieldsetLegend>
        {options.map((option) => (
          <FieldItem key={option.value}>
            <FieldLabel className="py-2 font-normal">
              <RadioGroupItem value={option.value} />
              <span className="wrap-anywhere min-w-0" suppressHydrationWarning>
                {option.label}
              </span>
            </FieldLabel>
          </FieldItem>
        ))}
      </Fieldset>
      {hint && <FieldDescription>{hint}</FieldDescription>}
      <FieldError />
    </Field>
  );
}

/** Takes the place of the form: that it came, what was in it, and a sheet for one's own papers. */
function Answer({
  email,
  facts,
  lost,
  at,
  title,
  reply,
  headingLevel,
  labels,
  onAgain,
}: {
  email: string;
  facts: [string, string][];
  lost: string[];
  at: string;
  title: string;
  reply: ReactNode;
  headingLevel: 2 | 3 | 4 | 5 | 6;
  labels: typeof ourLabels;
  onAgain: () => void;
}) {
  const top = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const { print, printing } = usePrint(sheet, { title, margin: "15mm" });
  // The form was long and its button stood at the end: without this, people would look at what comes after it.
  useLayoutEffect(() => {
    top.current?.scrollIntoView({ block: "start" });
  }, []);

  return (
    <div
      ref={top}
      className="min-w-0 scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+2rem)]"
    >
      <MessageFormSent
        email={email}
        reply={reply}
        focusOnMount
        headingLevel={headingLevel}
        labels={{ sent: labels.sent, answer: labels.answer, again: labels.again }}
        onAgain={onAgain}
      >
        {lost.length > 0 && (
          <Alert variant="warning" appearance="soft" size="sm" className="mb-4">
            {labels.lost(lost.join(", "))}
          </Alert>
        )}
        <div
          ref={sheet}
          className="rounded-xl border border-border bg-card p-5 text-card-foreground @2xl/section:p-6 print:border-0 print:p-0"
        >
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-border border-b pb-4">
            <p className="wrap-anywhere min-w-0 font-semibold text-base">{title}</p>
            <p className="text-muted-foreground">{at}</p>
          </div>
          <DescriptionList
            layout="side"
            size="sm"
            termWidth="12rem"
            items={facts.map(([term, value]) => ({
              id: term,
              term,
              value: <span className="wrap-anywhere whitespace-pre-line">{value}</span>,
            }))}
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          loading={printing}
          onClick={() => print()}
        >
          <PrinterIcon aria-hidden />
          {labels.print}
        </Button>
        {/* The note on the sample. Take it out with the two functions above. */}
        <p className="mt-4 text-muted-foreground">
          This is a sample, and nothing was sent. Put your request into{" "}
          <code className="wrap-anywhere">contact-project-form.tsx</code>.
        </p>
      </MessageFormSent>
    </div>
  );
}
