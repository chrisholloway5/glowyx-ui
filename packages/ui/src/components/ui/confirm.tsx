"use client";

import {
  type ComponentPropsWithoutRef,
  type FormEvent,
  forwardRef,
  type KeyboardEvent,
  type MutableRefObject,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { Alert, AlertDescription } from "./alert.js";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  type AlertDialogContentProps,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  type AlertDialogProps,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "./alert-dialog.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { type OpenDialogOptions, openDialog } from "./dialog-host.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Input } from "./input.js";

/** What the dialog says by itself. A function returns the whole sentence. */
export interface ConfirmLabels {
  /** Names the field for `requireText`. Default "Type … to confirm". */
  requireText: (text: ReactNode) => ReactNode;
  /** Said when that text is missing or differs. Default "This doesn't match …". */
  mismatch: (text: string) => string;
  /** Said when `onConfirm` fails without a message. Default "Something went wrong. Try again.". */
  failed: string;
}

/** What `promptText` says by itself. */
export interface PromptTextLabels {
  /** Said when a required text is empty. Default "Fill this in.". */
  required: string;
  /** Said when `onConfirm` or `validate` fails without a message. Default "Something went wrong. Try again.". */
  failed: string;
}

/** What `onConfirm` gets. */
export interface ConfirmContext {
  /** Aborted when somebody cancels an `abortable` one, or when the dialog goes away. Pass it to `fetch`. */
  signal: AbortSignal;
  /** Whether the checkbox is ticked. */
  checked: boolean;
}

interface QuestionOptions {
  /** The question, which names the dialog. */
  title: ReactNode;
  /** What will happen. Read out after the title. */
  description?: ReactNode | undefined;
  /** The text of the button that goes ahead: a verb, such as "Delete". Default `"Confirm"`. */
  action?: ReactNode | undefined;
  /** The text of the button that doesn't. Default `"Cancel"`. */
  cancel?: ReactNode | undefined;
  /** `"destructive"` for what can't be undone: a red button, and the focus starts on Cancel. Default `"default"`. */
  variant?: "default" | "destructive" | undefined;
  /** An icon in a quiet disc above the title. */
  icon?: ReactNode | undefined;
  /** Whether Cancel and Escape work while `onConfirm` runs, and abort its signal. Default `false`. */
  abortable?: boolean | undefined;
}

export interface ConfirmDialogOwnProps extends QuestionOptions {
  /**
   * Does it. With a promise the dialog stays and its button loads until that settles. If it rejects,
   * the dialog says the error's message, and people can try again.
   */
  onConfirm?: ((context: ConfirmContext) => unknown) | undefined;
  /** People have to type this first, such as the name of what they delete. Spaces around it don't count. */
  requireText?: string | undefined;
  /** Takes capitals and small letters for the same in `requireText`. Default `false`. */
  ignoreCase?: boolean | undefined;
  /** The label of a checkbox under the text, such as "Also delete its files". `onConfirm` gets `checked`. */
  checkbox?: ReactNode | undefined;
  /** Where the focus starts. Default: the field if there is one, Cancel if it is destructive, else the action. */
  focus?: "cancel" | "action" | undefined;
  /** The dialog's own words, for another language. */
  labels?: Partial<ConfirmLabels> | undefined;
  /** What opens it, such as a Button. Leave it out when you control `open`. */
  children?: ReactElement | undefined;
}

type RootProps = Pick<
  AlertDialogProps,
  "open" | "defaultOpen" | "onOpenChange" | "onOpenChangeComplete"
>;

export type ConfirmDialogProps = ConfirmDialogOwnProps &
  RootProps &
  Omit<AlertDialogContentProps, keyof ConfirmDialogOwnProps>;

type AlertDialogActions = NonNullable<
  NonNullable<ComponentPropsWithoutRef<typeof AlertDialog>["actionsRef"]>["current"]
>;

const failed = "Something went wrong. Try again.";
const confirmLabels: ConfirmLabels = {
  requireText: (text) => <>Type {text} to confirm</>,
  mismatch: (text) => `This doesn't match “${text}”.`,
  failed,
};
const promptLabels: PromptTextLabels = { required: "Fill this in.", failed };

const isPromise = <T,>(value: T | PromiseLike<T>): value is PromiseLike<T> =>
  typeof (value as PromiseLike<unknown> | null | undefined)?.then === "function";

/** `false` and an empty text come from a condition, such as `isOwner && "Also delete its files"`. */
const isShown = (node: ReactNode) => node != null && node !== false && node !== "";

function messageOf(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : error;
  return typeof message === "string" && message ? message : fallback;
}

/** One way to write a name: a file from a Mac may have its accents as letters of their own. */
function plain(text: string, ignoreCase: boolean): string {
  const same = text.normalize("NFC").trim();
  return ignoreCase ? same.toLowerCase() : same;
}

/** What is wrong with a text, or nothing. */
type Problem = string | null | undefined;

/** The one line of text it asks for. */
interface TextField {
  label: ReactNode;
  defaultValue?: string | undefined;
  placeholder?: string | undefined;
  check: (text: string) => Problem | Promise<Problem>;
  /** How much of the text is marked at first. */
  mark: (text: string) => number;
}

interface Answer {
  checked: boolean;
  text: string;
}

interface QuestionProps
  extends QuestionOptions,
    RootProps,
    Omit<AlertDialogContentProps, "title" | "children"> {
  children?: ReactElement | undefined;
  checkbox?: ReactNode | undefined;
  field?: TextField | undefined;
  focus?: "cancel" | "action" | undefined;
  failed: string;
  run: (answer: Answer & { signal: AbortSignal }) => unknown;
  /** Called once it went well, just before the dialog closes. */
  onDone?: ((answer: Answer) => void) | undefined;
}

/** What ConfirmDialog, confirm and promptText have in common. */
const Question = forwardRef<HTMLDivElement, QuestionProps>(function Question(
  {
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    onOpenChangeComplete,
    children,
    title,
    description,
    action,
    cancel,
    variant = "default",
    icon,
    abortable = false,
    checkbox,
    field,
    focus,
    failed,
    run,
    onDone,
    ...props
  },
  ref,
) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const actions = useRef<AlertDialogActions | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const actionButton = useRef<HTMLElement>(null);
  /** Set while something is under way. */
  const work = useRef<AbortController | null>(null);

  // Each opening starts anew, also one that comes while the last is still fading.
  const [opening, setOpening] = useState({ open, count: 0 });
  if (opening.open !== open) setOpening({ open, count: opening.count + (open ? 1 : 0) });

  // Closed or gone while something was under way: nobody waits for it any more, even if it never ends.
  // biome-ignore lint/correctness/useExhaustiveDependencies: closing it ends what the opening began
  useEffect(
    () => () => {
      work.current?.abort();
      work.current = null;
    },
    [open],
  );

  const start = focus ?? (field ? "field" : variant === "destructive" ? "cancel" : "action");
  return (
    <AlertDialog
      open={open}
      actionsRef={actions}
      onOpenChange={(next, details) => {
        // Closing it now would look as if that had been stopped.
        if (!next && work.current && !abortable) {
          details.cancel();
          return;
        }
        onOpenChange?.(next, details);
        if (!details.isCanceled) setOwnOpen(next);
      }}
      onOpenChangeComplete={onOpenChangeComplete}
    >
      {children && <AlertDialogTrigger render={children} />}
      <AlertDialogContent
        ref={ref}
        initialFocus={{ field: input, cancel: cancelButton, action: actionButton }[start]}
        {...props}
      >
        <QuestionForm
          key={opening.count}
          {...{ title, description, action, cancel, variant, icon, abortable, checkbox, field }}
          {...{ failed, run, onDone, open, work, input, cancelButton, actionButton }}
          close={() => actions.current?.close()}
        />
      </AlertDialogContent>
    </AlertDialog>
  );
});

interface QuestionFormProps
  extends QuestionOptions,
    Pick<QuestionProps, "checkbox" | "field" | "failed" | "run" | "onDone"> {
  open: boolean;
  work: MutableRefObject<AbortController | null>;
  input: RefObject<HTMLInputElement | null>;
  cancelButton: RefObject<HTMLButtonElement | null>;
  actionButton: RefObject<HTMLElement | null>;
  close: () => void;
}

function QuestionForm({
  title,
  description,
  action = "Confirm",
  cancel = "Cancel",
  variant,
  icon,
  abortable,
  checkbox,
  field,
  failed,
  run,
  onDone,
  open,
  work,
  input,
  cancelButton,
  actionButton,
  close,
}: QuestionFormProps) {
  const [checked, setChecked] = useState(false);
  const [pending, setPending] = useState(false);
  const [wrong, setWrong] = useState<string | null>(null);
  const [failure, setFailure] = useState<{ message: string } | null>(null);
  /** Counts the failures, so that the same message is read out again. */
  const failures = useRef(0);
  const marked = useRef(false);

  // Up to the first promise all of it runs within the press, which the browser may ask for.
  async function submit(event: FormEvent) {
    event.preventDefault();
    // React hands it on to a form around the trigger, although the dialog isn't in it.
    event.stopPropagation();
    if (!open || work.current) return;
    const controller = new AbortController();
    const { signal } = controller;
    // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
    work.current = controller;
    const answer: Answer = { checked, text: input.current?.value ?? "" };
    try {
      let problem = field?.check(answer.text);
      if (isPromise(problem)) {
        setPending(true);
        problem = await problem;
      }
      if (signal.aborted) return;
      if (problem) {
        setWrong(problem);
        setFailure(null);
        input.current?.focus();
        return;
      }
      const result = run({ ...answer, signal });
      if (isPromise(result)) {
        setPending(true);
        await result;
      }
      if (signal.aborted) return;
      work.current = null;
      onDone?.(answer);
      close();
    } catch (error) {
      if (signal.aborted) return;
      failures.current += 1;
      setFailure({ message: messageOf(error, failed) });
    } finally {
      if (work.current === controller) work.current = null;
      setPending(false);
    }
  }

  function markText() {
    if (marked.current || !field || !input.current) return;
    marked.current = true;
    input.current.setSelectionRange(0, field.mark(input.current.value));
  }

  function keepComposing(event: KeyboardEvent) {
    // This Enter takes a word that an input method offers. Safari tells it by 229 only.
    const composing = event.nativeEvent.isComposing || event.keyCode === 229;
    if (event.key === "Enter" && composing) event.preventDefault();
  }

  return (
    // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
    <form noValidate data-slot="confirm-form" className="contents" onSubmit={submit}>
      <div data-slot="confirm-head" className="flex flex-col gap-4">
        {isShown(icon) && (
          <span
            data-slot="confirm-icon"
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-foreground forced-colors:border [&>svg]:size-5"
          >
            {icon}
          </span>
        )}
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {isShown(description) && (
            // Not a paragraph, so that a list can stand in it.
            <AlertDialogDescription render={<div />}>{description}</AlertDialogDescription>
          )}
        </AlertDialogHeader>
      </div>
      {field && (
        <Field invalid={Boolean(wrong)}>
          <FieldLabel>
            <span data-slot="confirm-field-label" className="min-w-0 wrap-anywhere">
              {field.label}
            </span>
          </FieldLabel>
          <Input
            // The types of React 18 know no ref that says that it may be empty.
            ref={input as RefObject<HTMLInputElement>}
            defaultValue={field.defaultValue}
            placeholder={field.placeholder}
            readOnly={pending}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            onFocus={markText}
            onKeyDown={keepComposing}
            onValueChange={() => setWrong(null)}
          />
          {wrong && (
            <FieldError match role="alert" className="wrap-anywhere">
              {wrong}
            </FieldError>
          )}
        </Field>
      )}
      {isShown(checkbox) && (
        <Field>
          <FieldLabel>
            <Checkbox checked={checked} onCheckedChange={setChecked} readOnly={pending} />
            <span data-slot="confirm-checkbox-label" className="min-w-0">
              {checkbox}
            </span>
          </FieldLabel>
        </Field>
      )}
      {failure && (
        // eslint-disable-next-line -- it wants what an earlier render or an event left there
        <Alert key={failures.current} variant="error" size="sm">
          <AlertDescription className="wrap-anywhere">{failure.message}</AlertDescription>
        </Alert>
      )}
      <AlertDialogFooter>
        <AlertDialogClose
          ref={cancelButton as RefObject<HTMLButtonElement>}
          render={
            <Button variant="outline" disabled={pending && !abortable} focusableWhenDisabled />
          }
        >
          {cancel}
        </AlertDialogClose>
        <Button
          ref={actionButton as RefObject<HTMLElement>}
          type="submit"
          variant={variant}
          loading={pending}
        >
          {action}
        </Button>
      </AlertDialogFooter>
    </form>
  );
}

/** What `requireText` makes of the options that ConfirmDialog and confirm share. */
function askFor({
  requireText,
  ignoreCase = false,
  labels: own,
}: Pick<ConfirmDialogOwnProps, "requireText" | "ignoreCase" | "labels">) {
  const labels = { ...confirmLabels, ...own };
  const field: TextField | undefined = requireText
    ? {
        label: labels.requireText(
          <code
            data-slot="confirm-text"
            className="select-all rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.9em]"
          >
            {requireText}
          </code>,
        ),
        check: (text) =>
          plain(text, ignoreCase) === plain(requireText, ignoreCase)
            ? null
            : labels.mismatch(requireText),
        mark: (text) => text.length,
      }
    : undefined;
  return { field, failed: labels.failed };
}

/**
 * Asks before something happens: a title, a text and two buttons. It waits for `onConfirm`, says why
 * it failed, and lets people try again. A press beside it doesn't close it.
 */
export const ConfirmDialog = forwardRef<HTMLDivElement, ConfirmDialogProps>(function ConfirmDialog(
  { requireText, ignoreCase, labels, onConfirm, ...props },
  ref,
) {
  return (
    <Question
      ref={ref}
      {...props}
      {...askFor({ requireText, ignoreCase, labels })}
      run={({ signal, checked }) => onConfirm?.({ signal, checked })}
    />
  );
});

export interface ConfirmOptions
  extends Omit<ConfirmDialogOwnProps, "children" | "checkbox">,
    OpenDialogOptions {}

export interface ConfirmWithCheckboxOptions extends ConfirmOptions {
  /** The label of a checkbox under the text, such as "Don't ask again". It is part of the answer. */
  checkbox: ReactNode;
}

/** The answer of a `confirm` with a checkbox. */
export interface ConfirmAnswer {
  confirmed: boolean;
  /** `false` when it was cancelled. */
  checked: boolean;
}

/**
 * Asks in one line of code, in place of `window.confirm`: resolves with `true` once somebody has
 * agreed and `onConfirm` has gone well, and with `false` when they cancel. It never rejects. With a
 * `checkbox` it resolves with `{ confirmed, checked }`. It needs a `<DialogHost />` in the app.
 */
export function confirm(options: ConfirmWithCheckboxOptions): Promise<ConfirmAnswer>;
export function confirm(options: ConfirmOptions): Promise<boolean>;
export async function confirm({
  id,
  signal,
  host,
  ...options
}: ConfirmOptions & { checkbox?: ReactNode }): Promise<ConfirmAnswer | boolean> {
  const { requireText, ignoreCase, labels, onConfirm, ...question } = options;
  const answer = await openDialog<Answer>(
    ({ close, ...dialog }) => (
      <Question
        {...question}
        {...dialog}
        {...askFor({ requireText, ignoreCase, labels })}
        run={({ signal, checked }) => onConfirm?.({ signal, checked })}
        onDone={close}
      />
    ),
    { id, signal, host },
  );
  const confirmed = answer !== undefined;
  return options.checkbox == null ? confirmed : { confirmed, checked: answer?.checked ?? false };
}

export interface PromptTextOptions extends QuestionOptions, OpenDialogOptions {
  /** Names the field. */
  label: ReactNode;
  /** What is in the field at first. It is marked, so that typing replaces it. */
  defaultValue?: string | undefined;
  placeholder?: string | undefined;
  /** `"stem"` marks a file's name without its ending. Default `"all"`. */
  select?: "all" | "stem" | undefined;
  /** Doesn't take an empty text, or one of spaces only. Default `false`. */
  required?: boolean | undefined;
  /** Says what is wrong with a text, or returns nothing. May ask a server and return a promise. */
  validate?: ((text: string) => Problem | Promise<Problem>) | undefined;
  /** Does it while the dialog waits, as `confirm`'s does. */
  onConfirm?: ((context: { signal: AbortSignal; text: string }) => unknown) | undefined;
  /** The dialog's own words, for another language. */
  labels?: Partial<PromptTextLabels> | undefined;
}

/**
 * Asks for one line of text, in place of `window.prompt`: resolves with the text as it was typed, or
 * with `null` when somebody cancels. It needs a `<DialogHost />` in the app.
 */
export async function promptText({
  id,
  signal,
  host,
  label,
  defaultValue,
  placeholder,
  select = "all",
  required = false,
  validate,
  onConfirm,
  labels: own,
  ...question
}: PromptTextOptions): Promise<string | null> {
  const labels = { ...promptLabels, ...own };
  const field: TextField = {
    label,
    defaultValue,
    placeholder,
    check: (text) => (required && !text.trim() ? labels.required : validate?.(text)),
    mark(text) {
      const dot = select === "stem" ? text.lastIndexOf(".") : 0;
      // A name such as .gitignore has no ending.
      return dot > 0 ? dot : text.length;
    },
  };
  const answer = await openDialog<Answer>(
    ({ close, ...dialog }) => (
      <Question
        {...question}
        {...dialog}
        field={field}
        failed={labels.failed}
        run={({ signal, text }) => onConfirm?.({ signal, text })}
        onDone={close}
      />
    ),
    { id, signal, host },
  );
  return answer?.text ?? null;
}
