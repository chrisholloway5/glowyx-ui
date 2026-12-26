"use client";

import { cn } from "cn";
import {
  Button,
  downloadText,
  Field,
  FieldLabel,
  InlineMessage,
  Input,
  Progress,
  ProgressLabel,
  ProgressValue,
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  Result,
  ResultDescription,
  ResultIcon,
  ResultTitle,
  useToday,
} from "glowyx-ui";
import { DownloadIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type ReactNode,
  type SetStateAction,
  useEffect,
  useRef,
  useState,
} from "react";
import { type Heard, heard, isRefused, type Refused } from "./export-dialog-answer";
import { ExportChoices } from "./export-dialog-choices";
import {
  columns as ourColumns,
  fileName as ourFileName,
  forms as ourForms,
  labels as ourLabels,
  locale as ourLocale,
  scopes as ourScopes,
  start as ourStart,
  timeZone as ourTimeZone,
  type Row,
  type SavedForm,
  text,
} from "./export-dialog-data";
import { kindOf, textOf } from "./export-dialog-file";
import { ExportLook, useFirstRows } from "./export-dialog-look";
import { sampleForm, sampleNote, sampleRows } from "./export-dialog-sample";

export interface GetRowsOptions {
  /** How many are wanted, from the first on. */
  limit: number;
  /** Stops the request: somebody has pressed Stop, or chosen other rows. */
  signal: AbortSignal;
  /** Tells how many have arrived. */
  onProgress?: (done: number) => void;
}

export interface ExportRequest extends Omit<SavedForm, "name"> {
  scope: string;
}

export interface ExportDialogProps
  extends Omit<ComponentPropsWithoutRef<"div">, "title" | "children"> {
  /** The dialog's title. */
  title?: ReactNode;
  /** Beside the button: what there is to export. */
  summary?: ReactNode;
  /** Which rows can be exported, and how many each of them are. The second is chosen at the start. */
  scopes?: typeof ourScopes;
  columns?: typeof ourColumns;
  /** What people have kept under a name. */
  forms?: typeof ourForms;
  /** The columns and the form of the file that the dialog begins with. */
  start?: SavedForm;
  /** What the file is called, before the day and the ending. */
  fileName?: string;
  /** Gives the rows, the first five for the look and all of them for the file. */
  getRows?: (scope: string, options: GetRowsOptions) => Promise<readonly Row[] | Refused>;
  /**
   * Keeps a form of the file under a name. If the promise that it returns fails, or comes back with
   * `{ ok: false, message }`, the field stays and says so. Without it there is no button.
   */
  onRemember?: ((form: SavedForm) => unknown) | null;
  /**
   * Has a file made on your server, when it has more than `atOnce` rows. It says no as `onRemember` does.
   * Without it all are made here.
   */
  onAsk?: (request: ExportRequest) => Promise<unknown>;
  /** The most rows that are made in the browser when there is `onAsk`. */
  atOnce?: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<typeof ourLabels>;
  /** The language of the page. A file for spreadsheets has the numbers and dates of its region. */
  locale?: string;
  /** Whose clock the times in a file for spreadsheets are written by. */
  timeZone?: string;
}

type Phase =
  | { is: "choosing"; note?: { tone: "error" | "info"; text: string } }
  | { is: "making"; done: number; of: number; isAsking: boolean }
  | { is: "ready"; name: string; text: string; type: string; rows: number; of: number }
  | { is: "asked" };

/** The second at the start, or another one that has rows. */
const firstOf = (scopes: typeof ourScopes) =>
  (scopes.slice(1).find(({ count }) => count > 0) ?? scopes[0])?.value ?? "";

/** The question before an export: which rows, which columns, what kind of file, and a look at it. */
export function ExportDialog({
  title = text.title,
  summary = text.summary,
  scopes = ourScopes,
  columns = ourColumns,
  forms = ourForms,
  start = ourStart,
  fileName = ourFileName,
  getRows: givenRows,
  onRemember: givenRemember,
  onAsk,
  atOnce = 5000,
  open: givenOpen,
  onOpenChange,
  labels: ownLabels,
  locale = ourLocale,
  timeZone = ourTimeZone,
  className,
  ...props
}: ExportDialogProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const isSample = givenRows === undefined;
  const getRows = givenRows ?? sampleRows;
  // What nobody keeps isn't offered.
  const onRemember = givenRemember ?? (isSample && givenRemember !== null ? () => {} : null);
  const [ownOpen, setOwnOpen] = useState(false);
  const open = givenOpen ?? ownOpen;
  const [scope, setScope] = useState(() => firstOf(scopes));
  const [form, setFormState] = useState(start);
  /** Those that were kept here, until the page hands them in. */
  const [kept, setKept] = useState<readonly SavedForm[]>([]);
  const allForms = [
    ...forms,
    ...kept.filter(({ name }) => !forms.some((one) => one.name === name)),
  ];
  const [phase, setPhase] = useState<Phase>({ is: "choosing" });
  const isAsking = phase.is === "making" && phase.isAsking;
  const [wasOpen, setWasOpen] = useState(open);
  const [closedAt, setClosedAt] = useState<Phase | null>(null);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open) setClosedAt(phase);
    else {
      // What your server has said since, when a file was asked for, is still to be seen.
      if (!isAsking && (closedAt === null || phase === closedAt)) setPhase({ is: "choosing" });
      // The table may have other rows than the last time.
      if (!scopes.some(({ value, count }) => value === scope && count > 0)) {
        setScope(firstOf(scopes));
      }
    }
  }
  const today = useToday({ timeZone });
  const stop = useRef<AbortController | null>(null);
  const heading = useRef<HTMLElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const wants = useRef<"main" | "title" | null>(null);
  const number = new Intl.NumberFormat(locale);

  // What was pressed is gone in the next phase, and the focus with it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: it looks for what the new phase has drawn
  useEffect(() => {
    if (wants.current === "main") main.current?.focus();
    if (wants.current === "title") heading.current?.focus();
    wants.current = null;
  }, [phase]);
  // Nobody waits any more once the dialog or the page has gone.
  useEffect(() => {
    if (!open) return;
    return () => {
      stop.current?.abort();
      stop.current = null;
    };
  }, [open]);

  const chosen = scopes.find(({ value }) => value === scope);
  const count = chosen?.count ?? 0;
  // In their order, and without what may not be exported, also where a saved form still has it.
  const used = form.columns.flatMap(
    (id) => columns.find((column) => column.id === id && !column.locked) ?? [],
  );
  const options = { locale, timeZone };
  const first = useFirstRows(getRows, scope, open ? count : 0);
  const kind = kindOf(form.format);
  const name = `${fileName}${today ? `-${today}` : ""}.${kind.ending}`;
  const isLarge = onAsk !== undefined && count > atOnce;
  const missing = count === 0 ? labels.noRows : used.length === 0 ? labels.noColumns : null;

  function setForm(next: SetStateAction<SavedForm>) {
    setFormState(next);
    setPhase({ is: "choosing" });
  }

  function change(next: boolean) {
    setOwnOpen(next);
    onOpenChange?.(next);
  }

  function begin(note?: string | null, tone: "error" | "info" = "error") {
    wants.current = "main";
    setPhase({ is: "choosing", ...(note && { note: { tone, text: note } }) });
  }

  function make() {
    if (missing) return begin(missing);
    wants.current = "main";
    setPhase({ is: "making", done: 0, of: count, isAsking: isLarge });
    void (isLarge ? askForIt(onAsk) : makeIt());
  }

  async function askForIt(ask: NonNullable<typeof onAsk>) {
    const request = { scope, columns: used.map(({ id }) => id), format: form.format };
    const result = await heard(() => ask(request), labels.notAsked);
    if (!result.ok) return begin(result.note);
    wants.current = "title";
    setPhase({ is: "asked" });
  }

  async function makeIt() {
    const control = new AbortController();
    const { signal } = control;
    stop.current = control;
    // After Stop, and once the dialog has gone, nothing that comes late counts.
    const isWanted = () => stop.current === control;
    const onProgress = (done: number) => {
      if (!isWanted()) return;
      setPhase((now) => (now.is === "making" ? { ...now, done: Math.min(done, now.of) } : now));
    };
    let note: string | null = labels.failed;
    try {
      const rows = await getRows(scope, { limit: count, signal, onProgress });
      if (!isWanted()) return;
      if (!isRefused(rows)) {
        const whole = textOf(rows, used, form.format, options);
        downloadText(whole, name, kind.type);
        stop.current = null;
        wants.current = "main";
        const { type } = kind;
        setPhase({ is: "ready", name, text: whole, type, rows: rows.length, of: count });
        return;
      }
      note = rows.message || (rows.canceled ? null : labels.failed);
    } catch {
      if (!isWanted()) return;
    }
    stop.current = null;
    begin(note);
  }

  /** At once, also where `getRows` doesn't heed its signal. */
  function halt() {
    stop.current?.abort();
    stop.current = null;
    begin(labels.stopped, "info");
  }

  async function remember(as: string): Promise<Heard<unknown>> {
    const saved = { ...form, name: as };
    const result = await heard(async () => onRemember?.(saved), labels.notSaved);
    if (!result.ok) return result;
    setKept((last) => [...last.filter(({ name }) => name !== as), saved]);
    // Whoever has chosen something else meanwhile keeps that.
    setFormState((now) => (now === form ? saved : now));
    if (isSample) setPhase({ is: "choosing", note: { tone: "info", text: sampleForm } });
    return result;
  }

  const isDone = phase.is === "ready" || phase.is === "asked";

  return (
    <div
      {...props}
      className={cn(
        "flex w-full min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3 p-4 text-foreground in-data-[slot=dashboard]:p-0",
        className,
      )}
    >
      {summary && <p className="wrap-anywhere min-w-0 text-muted-foreground text-sm">{summary}</p>}
      <Button variant="outline" onClick={() => change(true)}>
        <DownloadIcon aria-hidden="true" />
        {labels.open}
      </Button>
      <ResponsiveDialog open={open} onOpenChange={change}>
        <ResponsiveDialogContent
          closeLabel={labels.close}
          scroll="body"
          className={cn(!isDone && "sm:max-w-4xl")}
        >
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
          </ResponsiveDialogHeader>
          {isDone ? (
            <>
              <ResponsiveDialogBody>
                <Result
                  size="md"
                  // The title says it already.
                  statusLabel={null}
                  status={phase.is === "ready" ? "success" : "pending"}
                >
                  <ResultIcon />
                  <ResultTitle ref={heading} tabIndex={-1} render={<p />} className="wrap-anywhere">
                    {phase.is === "ready" ? labels.ready(phase.name) : labels.asked}
                  </ResultTitle>
                  <ResultDescription>
                    {phase.is === "ready"
                      ? `${labels.readyRows(
                          phase.rows,
                          number.format(phase.rows),
                          phase.rows === phase.of ? null : number.format(phase.of),
                        )} ${labels.readyText}`
                      : labels.askedText}
                    {isSample && ` ${sampleNote}`}
                  </ResultDescription>
                </Result>
              </ResponsiveDialogBody>
              <ResponsiveDialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    wants.current = "main";
                    setPhase({ is: "choosing" });
                  }}
                >
                  {labels.back}
                </Button>
                {phase.is === "ready" ? (
                  <Button
                    ref={main}
                    onClick={() => downloadText(phase.text, phase.name, phase.type)}
                  >
                    {labels.again}
                  </Button>
                ) : (
                  <Button onClick={() => change(false)}>{labels.close}</Button>
                )}
              </ResponsiveDialogFooter>
            </>
          ) : (
            <>
              <ResponsiveDialogBody>
                <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                  <fieldset disabled={phase.is === "making"} className="contents">
                    <div className="flex min-w-0 flex-col gap-6">
                      <ExportChoices
                        {...{ scopes, scope, columns, form, setForm, labels, locale }}
                        forms={allForms}
                        setScope={(next) => {
                          setScope(next);
                          setPhase({ is: "choosing" });
                        }}
                      />
                      {onRemember && <Remember labels={labels} onSave={remember} />}
                    </div>
                  </fieldset>
                  <ExportLook
                    {...{ first, options, labels, name, count, missing }}
                    columns={used}
                    format={form.format}
                    onRetry={first.retry}
                  />
                </div>
              </ResponsiveDialogBody>
              <ResponsiveDialogFooter className="flex-row flex-wrap items-center max-sm:[&>button]:flex-1">
                {phase.is === "making" ? (
                  <Progress
                    value={isAsking ? null : phase.done}
                    max={phase.of}
                    locale={locale}
                    className="min-w-40 flex-1"
                  >
                    <ProgressLabel>{labels.making}</ProgressLabel>
                    {!isAsking && <ProgressValue />}
                  </Progress>
                ) : (
                  <InlineMessage
                    live="polite"
                    tone={phase.note?.tone}
                    className="me-auto min-w-0 grow basis-60 empty:basis-0 max-sm:not-empty:basis-full"
                  >
                    {phase.note?.text ?? (isLarge && labels.large(number.format(count)))}
                  </InlineMessage>
                )}
                {isAsking ? (
                  // What a server has been asked for can't be stopped from here.
                  <Button ref={main} loading>
                    {labels.ask}
                  </Button>
                ) : phase.is === "making" ? (
                  <Button
                    ref={main}
                    variant="outline"
                    // It stands where Export stood: the second press of a double click isn't meant.
                    onClick={(event) => event.detail < 2 && halt()}
                  >
                    {labels.stop}
                  </Button>
                ) : (
                  <>
                    <Button variant="outline" onClick={() => change(false)}>
                      {labels.cancel}
                    </Button>
                    <Button ref={main} onClick={make}>
                      {isLarge
                        ? labels.ask
                        : count === 1
                          ? labels.submitOne
                          : labels.submit(number.format(count))}
                    </Button>
                  </>
                )}
              </ResponsiveDialogFooter>
            </>
          )}
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </div>
  );
}

/** Keeps the choices under a name. The field comes only when somebody wants it. */
function Remember({
  labels,
  onSave,
}: {
  labels: typeof ourLabels;
  onSave: (name: string) => Promise<Heard<unknown>>;
}) {
  const [name, setName] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  function show() {
    setName("");
    requestAnimationFrame(() => field.current?.focus());
  }
  async function save() {
    if (isSaving) return;
    if (!name?.trim()) return field.current?.focus();
    const from = document.activeElement;
    setIsSaving(true);
    setProblem(null);
    const result = await onSave(name.trim());
    setIsSaving(false);
    if (!result.ok) return setProblem(result.note);
    // The field goes. Whoever has gone on to something else meanwhile stays there.
    const isWaiting = document.activeElement === from || document.activeElement === document.body;
    setName(null);
    if (isWaiting) requestAnimationFrame(() => opener.current?.focus());
  }

  if (name === null) {
    return (
      <Button ref={opener} variant="ghost" size="sm" className="-ms-3 self-start" onClick={show}>
        {labels.remember}
      </Button>
    );
  }
  return (
    <Field>
      <FieldLabel>{labels.rememberAs}</FieldLabel>
      <div className="flex min-w-0 gap-2">
        <Input
          ref={field}
          maxLength={40}
          autoComplete="off"
          value={name}
          onValueChange={setName}
          onKeyDown={(event) => {
            if (event.key === "Enter") void save();
          }}
        />
        <Button variant="outline" loading={isSaving} onClick={() => void save()}>
          {labels.save}
        </Button>
      </div>
      <InlineMessage tone="error" live="assertive">
        {problem}
      </InlineMessage>
    </Field>
  );
}
