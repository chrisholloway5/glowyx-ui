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
import { sampleNote, sampleRows } from "./export-dialog-sample";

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
  getRows?: (scope: string, options: GetRowsOptions) => Promise<readonly Row[]>;
  /** Keeps a form of the file under a name. `null` takes the button away. */
  onRemember?: ((form: SavedForm) => unknown) | null;
  /** Has a file made on your server, when it has more than `atOnce` rows. Without it all are made here. */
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
  | { is: "making"; done: number }
  | { is: "ready"; name: string; text: string; type: string }
  | { is: "asked" };

/** The question before an export: which rows, which columns, what kind of file, and a look at it. */
export function ExportDialog({
  title = text.title,
  summary = text.summary,
  scopes = ourScopes,
  columns = ourColumns,
  forms = ourForms,
  start = ourStart,
  fileName = ourFileName,
  getRows = sampleRows,
  onRemember,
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
  const [ownOpen, setOwnOpen] = useState(false);
  const open = givenOpen ?? ownOpen;
  const [scope, setScope] = useState(
    () => (scopes.slice(1).find(({ count }) => count > 0) ?? scopes[0])?.value ?? "",
  );
  const [form, setFormState] = useState(start);
  const [phase, setPhase] = useState<Phase>({ is: "choosing" });
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setPhase({ is: "choosing" });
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
    if (open) return () => stop.current?.abort();
  }, [open]);

  const chosen = scopes.find(({ value }) => value === scope);
  const count = chosen?.count ?? 0;
  // In their order, and without what may not be exported, also where a saved form still has it.
  const used = form.columns.flatMap(
    (id) => columns.find((column) => column.id === id && !column.locked) ?? [],
  );
  const options = { locale, timeZone };
  const first = useFirstRows(getRows, scope, open && count > 0);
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

  async function make() {
    if (missing) {
      setPhase({ is: "choosing", note: { tone: "error", text: missing } });
      return;
    }
    const control = new AbortController();
    const { signal } = control;
    stop.current = control;
    wants.current = "main";
    setPhase({ is: "making", done: 0 });
    try {
      if (isLarge) {
        await onAsk({ scope, columns: used.map(({ id }) => id), format: form.format });
        wants.current = "title";
        setPhase({ is: "asked" });
        return;
      }
      const onProgress = (done: number) =>
        !signal.aborted && setPhase({ is: "making", done: Math.min(done, count) });
      const rows = await getRows(scope, { limit: count, signal, onProgress });
      signal.throwIfAborted();
      const whole = textOf(rows, used, form.format, options);
      downloadText(whole, name, kind.type);
      wants.current = "main";
      setPhase({ is: "ready", name, text: whole, type: kind.type });
    } catch {
      // Whoever has closed the dialog meanwhile finds it as it was at the start.
      wants.current = "main";
      setPhase({
        is: "choosing",
        note: signal.aborted
          ? { tone: "info", text: labels.stopped }
          : { tone: "error", text: labels.failed },
      });
    }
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
                    {phase.is === "ready" ? labels.readyText : labels.askedText}
                    {getRows === sampleRows && ` ${sampleNote}`}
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
                        {...{ scopes, scope, columns, forms, form, setForm, labels, locale }}
                        setScope={(next) => {
                          setScope(next);
                          setPhase({ is: "choosing" });
                        }}
                      />
                      {onRemember !== null && (
                        <Remember
                          labels={labels}
                          onSave={(as) => {
                            const saved = { ...form, name: as };
                            onRemember?.(saved);
                            setFormState(saved);
                          }}
                        />
                      )}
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
                    value={isLarge ? null : phase.done}
                    max={count}
                    locale={locale}
                    className="min-w-40 flex-1"
                  >
                    <ProgressLabel>{labels.making}</ProgressLabel>
                    {!isLarge && <ProgressValue />}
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
                {phase.is === "making" && isLarge ? (
                  // What a server has been asked for can't be stopped from here.
                  <Button ref={main} loading>
                    {labels.ask}
                  </Button>
                ) : phase.is === "making" ? (
                  <Button ref={main} variant="outline" onClick={() => stop.current?.abort()}>
                    {labels.stop}
                  </Button>
                ) : (
                  <>
                    <Button variant="outline" onClick={() => change(false)}>
                      {labels.cancel}
                    </Button>
                    <Button ref={main} onClick={() => void make()}>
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
  onSave: (name: string) => void;
}) {
  const [name, setName] = useState<string | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  function show() {
    setName("");
    requestAnimationFrame(() => field.current?.focus());
  }
  function save() {
    if (!name?.trim()) return field.current?.focus();
    onSave(name.trim());
    setName(null);
    requestAnimationFrame(() => opener.current?.focus());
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
            if (event.key === "Enter") save();
          }}
        />
        <Button variant="outline" onClick={save}>
          {labels.save}
        </Button>
      </div>
    </Field>
  );
}
