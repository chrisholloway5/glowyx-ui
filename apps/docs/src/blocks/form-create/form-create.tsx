"use client";

import { cn } from "cn";
import {
  Alert,
  AlertActions,
  AlertDescription,
  AlertTitle,
  Button,
  buttonVariants,
  ConfirmDialog,
  ErrorSummary,
  type FileUploadTask,
  Form,
  FormActions,
  InlineMessage,
  type LeaveRouter,
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
  Result,
  ResultActions,
  ResultDescription,
  ResultIcon,
  ResultTitle,
  type UploadFile,
  useDraft,
  useLeaveGuard,
} from "glowyx-ui";
import { ArrowLeftIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { heard, type Refused } from "./form-create-answer";
import {
  type EventValues,
  audiences as ourAudiences,
  back as ourBack,
  currency as ourCurrency,
  halls as ourHalls,
  kinds as ourKinds,
  labels as ourLabels,
  locale as ourLocale,
  sections as ourSections,
  values as ourValues,
  text,
} from "./form-create-data";
import { EventFields, onSaleIn } from "./form-create-fields";
import { EventPreview } from "./form-create-preview";
import { pretend, pretendUpload, sampleNote } from "./form-create-sample";

/** What `onCreate` may answer with. */
export interface Created {
  /** The new event's own page. */
  href?: string | undefined;
}

export interface FormCreateProps
  extends Omit<ComponentPropsWithoutRef<"div">, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  /** The way back. Cancel leads there as well. */
  back?: { label: string; href: string } | null;
  /** What the form begins with. */
  values?: EventValues;
  kinds?: typeof ourKinds;
  halls?: typeof ourHalls;
  audiences?: typeof ourAudiences;
  /** The titles of the sections, and what stands beside their fields. */
  sections?: typeof ourSections;
  /**
   * Creates the event. Reject it with an Error to say why that didn't work, or with
   * `{ fields: { title: "…" } }` to say it at the fields. `{ ok: false, message, errors }` as an answer does
   * the same. Whatever happens, nothing in the form is lost.
   */
  onCreate?: (
    values: EventValues,
    pictures: UploadFile[],
    // biome-ignore lint/suspicious/noConfusingVoidType: a function that answers nothing is right as well
  ) => Promise<Created | Refused | void>;
  /**
   * Keeps what is there on your server, finished or not, and says no as `onCreate` does. Without it there is
   * no button for that.
   */
  onSaveDraft?: ((values: EventValues, pictures: UploadFile[]) => Promise<unknown>) | null;
  /**
   * Sends one picture at once, and gives the text that stands for it from then on. Without it `onCreate` gets
   * the files themselves.
   */
  onUpload?: (task: FileUploadTask) => Promise<unknown>;
  /** Names the draft on this device, such as "event-new". Without it nothing is kept there. */
  draftKey?: string;
  /** Whether whoever is signed in may create an event. If not, they can only save a draft. */
  mayCreate?: boolean;
  /** The router of your app, so that its links ask as well: Next.js's `useRouter()` fits as it is. */
  router?: LeaveRouter;
  headingLevel?: 1 | 2;
  labels?: Partial<typeof ourLabels>;
  /** The language of the numbers, prices and dates. */
  locale?: string;
  currency?: string;
}

const none: EventValues = {
  title: "",
  kind: null,
  about: "",
  day: null,
  begins: null,
  ends: null,
  hall: null,
  tickets: [{ name: "", price: null, places: null }],
  audience: "everyone",
};
const noErrors: Record<string, string> = {};

const idsOf = (pictures: readonly UploadFile[]) => pictures.map(({ id }) => id).join(" ");

type Doing = "creating" | "saving" | null;
type Outcome = { tone: "error" | "success" | "info"; text: string } | null;

/** A page to add one thing with many fields: sections with explanations, a preview, and one Create. */
export function FormCreate({
  title = text.title,
  description = text.description,
  back = ourBack,
  values: start = ourValues,
  kinds = ourKinds,
  halls = ourHalls,
  audiences = ourAudiences,
  sections = ourSections,
  onCreate,
  onSaveDraft,
  onUpload,
  draftKey,
  mayCreate = true,
  router,
  headingLevel = 1,
  labels: ownLabels,
  locale = ourLocale,
  currency = ourCurrency,
  className,
  ...props
}: FormCreateProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const titleId = useId();
  const [values, setValues] = useState(start);
  const [pictures, setPictures] = useState<UploadFile[]>([]);
  /** What leaving wouldn't lose: the form at the start, or as it was last saved. */
  const [kept, setKept] = useState({ values: start, pictures: "" });
  const [errors, setErrors] = useState(noErrors);
  const [doing, setDoing] = useState<Doing>(null);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [created, setCreated] = useState<{ title: string; href?: string | undefined } | null>(null);
  const [round, setRound] = useState(0);
  // Two presses can come before the button knows that it works.
  const isBusy = useRef(false);

  const draft = useDraft({ key: created ? undefined : draftKey, values });
  const isChanged =
    JSON.stringify(values) !== JSON.stringify(kept.values) || idsOf(pictures) !== kept.pictures;
  /** While something is sent somebody may type on. */
  const latest = useRef(values);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    latest.current = values;
  });
  // The button that asked for another one has gone with the page it was on.
  useEffect(() => {
    if (round > 0) form.current?.querySelector("input")?.focus();
  }, [round]);
  const { blocked, proceed, stay } = useLeaveGuard(isChanged && !created, { router });

  const Title = `h${headingLevel}` as "h1";
  const Heading = `h${headingLevel + 1}` as "h2";
  const isSample = !onCreate;
  // What nobody keeps isn't offered, and what nobody sends isn't said to be on its way.
  const keepDraft = onSaveDraft ?? (isSample && onSaveDraft !== null ? pretend : null);
  const upload = onUpload ?? (isSample ? pretendUpload : undefined);
  const preview = (
    <EventPreview
      {...{ values, kinds, halls, labels, locale, currency }}
      picture={pictures.find(({ status }) => status !== "error")}
    />
  );

  function set(change: Partial<EventValues>) {
    // It would be gone with the form once the event is there.
    if (doing === "creating") return;
    setValues((last) => ({ ...last, ...change }));
    setOutcome(null);
    // The hall is too small for the tickets, or the tickets are too many for the hall.
    if (errors.hall && ("tickets" in change || "hall" in change)) {
      setErrors(Object.fromEntries(Object.entries(errors).filter(([name]) => name !== "hall")));
    }
  }

  /** One thing at a time, and never the same twice. */
  async function run<Answer>(
    what: Doing,
    work: () => Promise<Answer | Refused>,
    then: (answer: Answer) => void,
  ) {
    if (isBusy.current) return;
    isBusy.current = true;
    setDoing(what);
    setOutcome(null);
    const result = await heard(work, labels.notSaved);
    isBusy.current = false;
    setDoing(null);
    if (result.ok) then(result.answer);
    else if (result.fields) setErrors(result.fields);
    else if (result.note) setOutcome({ tone: "error", text: result.note });
  }

  function create() {
    if (!mayCreate) return;
    const hall = halls.find(({ value }) => value === values.hall);
    const onSale = onSaleIn(values.tickets);
    if (hall && onSale > hall.places) {
      const number = new Intl.NumberFormat(locale);
      const [places, sold] = [number.format(hall.places), number.format(onSale)];
      setErrors({ hall: labels.tooMany(hall.label, places, sold) });
      return;
    }
    setErrors(noErrors);
    void run<Created | undefined>(
      "creating",
      async () => (await (onCreate ?? pretend)(values, pictures)) ?? undefined,
      (answer) => {
        draft.clear();
        setCreated({ title: values.title.trim(), href: answer?.href });
      },
    );
  }

  function saveDraft(keep: NonNullable<typeof keepDraft>) {
    void run<unknown>(
      "saving",
      () => keep(values, pictures),
      () => {
        // What was typed meanwhile is on this device alone.
        if (JSON.stringify(latest.current) === JSON.stringify(values)) draft.clear();
        setKept({ values, pictures: idsOf(pictures) });
        setOutcome(
          keep === pretend
            ? { tone: "info", text: sampleNote }
            : { tone: "success", text: labels.draftSaved },
        );
      },
    );
  }

  function beginAnew() {
    setValues(none);
    setPictures([]);
    setKept({ values: none, pictures: "" });
    setErrors(noErrors);
    setCreated(null);
    // A new form, which knows nothing of what was wrong in the last one.
    setRound(round + 1);
  }

  if (created) {
    return (
      <div {...props} className={cn("w-full min-w-0 p-4 py-12 text-foreground", className)}>
        <Result focusOnMount statusLabel={null}>
          <ResultIcon />
          <ResultTitle render={<Title />}>{labels.created(created.title)}</ResultTitle>
          <ResultDescription>{isSample ? sampleNote : labels.createdText}</ResultDescription>
          <ResultActions>
            {created.href && (
              <a href={created.href} className={buttonVariants()}>
                {labels.open}
              </a>
            )}
            <Button variant={created.href ? "outline" : "default"} onClick={beginAnew}>
              {labels.another}
            </Button>
          </ResultActions>
        </Result>
      </div>
    );
  }

  return (
    <div {...props} className={cn("@container/create w-full min-w-0 text-foreground", className)}>
      <div className="mx-auto max-w-6xl p-4 pb-0 @2xl/create:p-6 @2xl/create:pb-0">
        <header className="flex min-w-0 flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="min-w-0">
            {back && (
              <a
                href={back.href}
                className="-ms-1 mb-2 inline-flex min-h-6 max-w-full items-center gap-1.5 rounded-sm px-1 text-muted-foreground text-sm hover:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
              >
                <ArrowLeftIcon aria-hidden="true" className="size-4 shrink-0 rtl:rotate-180" />
                <span className="wrap-anywhere min-w-0">{back.label}</span>
              </a>
            )}
            <Title
              id={titleId}
              className="wrap-break-word text-balance font-extrabold font-stretch-expanded text-[min(2.25rem,12cqi)] leading-[1.1] tracking-tight"
            >
              {title}
            </Title>
            {description && (
              <p className="mt-2 max-w-prose text-pretty text-muted-foreground">{description}</p>
            )}
          </div>
          <ResponsiveDialog>
            <ResponsiveDialogTrigger
              render={<Button variant="outline" className="@6xl/create:hidden" />}
            >
              {labels.preview}
            </ResponsiveDialogTrigger>
            <ResponsiveDialogContent closeLabel={labels.close}>
              <ResponsiveDialogHeader>
                <ResponsiveDialogTitle>{labels.preview}</ResponsiveDialogTitle>
              </ResponsiveDialogHeader>
              <ResponsiveDialogBody>{preview}</ResponsiveDialogBody>
            </ResponsiveDialogContent>
          </ResponsiveDialog>
        </header>

        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-x-12 @6xl/create:grid-cols-[minmax(0,1fr)_19rem]">
          <Form
            ref={form}
            key={round}
            aria-labelledby={titleId}
            validationMode="onBlur"
            errors={errors}
            // What was said of the last try stays until this one, and mustn't hold it back: another day helps
            // as well where a hall was taken. At once, or the form would be looked through with it.
            onSubmitCapture={() => errors !== noErrors && flushSync(() => setErrors(noErrors))}
            onFormSubmit={create}
            className="min-w-0"
          >
            {draft.found && (
              <Alert variant="info">
                <AlertTitle>{labels.found}</AlertTitle>
                <AlertDescription>{labels.foundText(draft.found.values.title)}</AlertDescription>
                <AlertActions>
                  <Button size="sm" onClick={() => setValues(draft.restore())}>
                    {labels.goOn}
                  </Button>
                  <Button size="sm" variant="outline" onClick={draft.discard}>
                    {labels.beginAnew}
                  </Button>
                </AlertActions>
              </Alert>
            )}
            {!mayCreate && <InlineMessage tone="info">{labels.noPublish}</InlineMessage>}
            <ErrorSummary title={labels.check} />
            <EventFields
              {...{ values, set, pictures, setPictures, kinds, halls, audiences, sections }}
              {...{ labels, locale, currency }}
              upload={upload}
              heading={Heading}
            />
            <FormActions sticky align="end">
              <InlineMessage
                live="polite"
                tone={outcome?.tone}
                className="me-auto min-w-0 basis-60 grow empty:basis-0"
              >
                {outcome?.text}
              </InlineMessage>
              {/* On a phone the way back over the title does the same, and the bar stays one row. */}
              {back && (
                <a
                  href={back.href}
                  className={cn(buttonVariants({ variant: "ghost" }), "@max-md/create:hidden")}
                >
                  {labels.cancel}
                </a>
              )}
              {keepDraft && (
                <Button
                  variant={mayCreate ? "outline" : "default"}
                  loading={doing === "saving"}
                  onClick={() => saveDraft(keepDraft)}
                >
                  {labels.saveDraft}
                </Button>
              )}
              {mayCreate && (
                <Button type="submit" loading={doing === "creating"}>
                  {labels.create}
                </Button>
              )}
            </FormActions>
          </Form>
          <section
            aria-label={labels.preview}
            className="sticky top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+1.5rem)] hidden min-w-0 @6xl/create:block"
          >
            <Heading className="mb-2 font-medium text-muted-foreground text-sm">
              {labels.preview}
            </Heading>
            {preview}
          </section>
        </div>
      </div>
      <ConfirmDialog
        open={blocked !== null}
        onOpenChange={(open) => !open && stay()}
        title={labels.leave}
        description={
          draft.savedAt === null ? labels.leaveText : labels.leaveDraft(pictures.length > 0)
        }
        action={labels.leaveAction}
        cancel={labels.stay}
        onConfirm={proceed}
      />
    </div>
  );
}
