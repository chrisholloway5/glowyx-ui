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
import { type ComponentPropsWithoutRef, type ReactNode, useId, useRef, useState } from "react";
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
   * `{ fields: { title: "…" } }` to say it at the fields. Whatever happens, nothing in the form is lost.
   */
  // biome-ignore lint/suspicious/noConfusingVoidType: a function that answers nothing is right as well
  onCreate?: (values: EventValues, pictures: UploadFile[]) => Promise<Created | void>;
  /** Keeps what is there on your server, finished or not. `null` takes the button away. */
  onSaveDraft?: ((values: EventValues, pictures: UploadFile[]) => Promise<unknown>) | null;
  /** Sends one picture, and gives the text that stands for it from then on. */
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

/** What a server says about single fields. */
function fieldsOf(reason: unknown): Record<string, string> | null {
  const fields = (reason as { fields?: Record<string, string> } | null)?.fields;
  return fields && Object.keys(fields).length > 0 ? fields : null;
}
const reasonOf = (reason: unknown) => (reason instanceof Error && reason.message) || null;

type Doing = "creating" | "saving" | null;
type Outcome = { tone: "error" | "success"; text: string } | null;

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
  const [kept, setKept] = useState({ values: start, pictures: 0 });
  const [errors, setErrors] = useState(noErrors);
  const [doing, setDoing] = useState<Doing>(null);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [created, setCreated] = useState<{ title: string; href?: string | undefined } | null>(null);
  const [round, setRound] = useState(0);
  // Two presses can come before the button knows that it works.
  const isBusy = useRef(false);

  const draft = useDraft({ key: created ? undefined : draftKey, values });
  const isChanged =
    JSON.stringify(values) !== JSON.stringify(kept.values) || pictures.length !== kept.pictures;
  const { blocked, proceed, stay } = useLeaveGuard(isChanged && !created, { router });

  const Title = `h${headingLevel}` as "h1";
  const Heading = `h${headingLevel + 1}` as "h2";
  const isSample = !onCreate;
  const preview = (
    <EventPreview
      {...{ values, kinds, halls, labels, locale, currency }}
      picture={pictures.find(({ status }) => status !== "error")}
    />
  );

  function set(change: Partial<EventValues>) {
    setValues((last) => ({ ...last, ...change }));
    setOutcome(null);
    // The hall is too small for the tickets, or the tickets are too many for the hall.
    if (errors.hall && ("tickets" in change || "hall" in change)) {
      setErrors(Object.fromEntries(Object.entries(errors).filter(([name]) => name !== "hall")));
    }
  }

  /** One thing at a time, and never the same twice. */
  async function run(what: Doing, work: () => Promise<void>) {
    if (isBusy.current) return;
    isBusy.current = true;
    setDoing(what);
    setOutcome(null);
    try {
      await work();
    } catch (reason) {
      const fields = fieldsOf(reason);
      if (fields) setErrors(fields);
      else setOutcome({ tone: "error", text: reasonOf(reason) ?? labels.notSaved });
    }
    isBusy.current = false;
    setDoing(null);
  }

  function create() {
    const hall = halls.find(({ value }) => value === values.hall);
    const onSale = onSaleIn(values.tickets);
    if (hall && onSale > hall.places) {
      const number = new Intl.NumberFormat(locale);
      const [places, sold] = [number.format(hall.places), number.format(onSale)];
      setErrors({ hall: labels.tooMany(hall.label, places, sold) });
      return;
    }
    setErrors(noErrors);
    void run("creating", async () => {
      const answer = await (onCreate ?? pretend)(values, pictures);
      draft.clear();
      setCreated({ title: values.title.trim(), href: answer?.href });
    });
  }

  function saveDraft() {
    void run("saving", async () => {
      await (onSaveDraft ?? pretend)(values, pictures);
      draft.clear();
      setKept({ values, pictures: pictures.length });
      setOutcome({ tone: "success", text: labels.draftSaved });
    });
  }

  function beginAnew() {
    setValues(none);
    setPictures([]);
    setKept({ values: none, pictures: 0 });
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

  const canSave = onSaveDraft !== null;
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
            key={round}
            aria-labelledby={titleId}
            validationMode="onBlur"
            errors={errors}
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
              upload={onUpload ?? pretendUpload}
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
              {canSave && (
                <Button
                  variant={mayCreate ? "outline" : "default"}
                  loading={doing === "saving"}
                  onClick={saveDraft}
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
        description={draft.savedAt === null ? labels.leaveText : labels.leaveDraft}
        action={labels.leaveAction}
        cancel={labels.stay}
        onConfirm={proceed}
      />
    </div>
  );
}
