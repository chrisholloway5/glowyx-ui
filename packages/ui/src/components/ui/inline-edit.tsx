"use client";

import { cn } from "cn";
import { CheckIcon, LoaderCircleIcon, PencilIcon, XIcon } from "lucide-react";
import {
  createContext,
  type FocusEvent,
  type FormEvent,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type MutableRefObject,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import { fieldClasses } from "../../lib/field-styles.js";
import { isSubmitKey } from "../../lib/submit-key.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { IconButton, type IconButtonProps } from "./icon-button.js";

type Size = "sm" | "md" | "lg" | "inherit";
type CloseReason = "save" | "cancel" | "blur";

export interface InlineEditLabels {
  /** The name of the button that begins. Default `"Edit title"`, with your `label`. */
  edit: (label: string) => string;
  /** The names of the two buttons of InlineEditActions. Default `"Save"` and `"Cancel"`. */
  save: string;
  cancel: string;
  /** Spoken while it saves, when it has saved and when a change was taken back. */
  saving: string;
  saved: string;
  canceled: string;
  /** Shown when `onSave` fails without a message. Default `"That couldn't be saved. Try again."` */
  failed: string;
}

export interface InlineEditEditingDetails {
  /**
   * Why it opened or closed: somebody began, saved, gave up or left the field, or saving failed and
   * the text came back.
   */
  reason: "edit" | CloseReason | "failed";
}

export interface InlineEditOwnProps {
  /** What the text is, as in a sentence: `"title"`. It names the field and, as "Edit title", the button. */
  label: string;
  /** The saved text, when you keep it yourself. */
  value?: string | undefined;
  /** The text to begin with. Default `""`. */
  defaultValue?: string | undefined;
  /** Called with the new text once it is saved, and not at every key. */
  onValueChange?: ((value: string) => void) | undefined;
  /**
   * Saves the text. While its promise runs, the new text shows with a spinner. If it is rejected, the
   * field opens again with the text and the error's message.
   */
  onSave?: ((value: string) => unknown) | undefined;
  /** Whether the field is open, when you keep that yourself. */
  editing?: boolean | undefined;
  /**
   * Whether the field is open at first. It takes the focus only with `autoFocus` on InlineEditInput.
   * Default `false`.
   */
  defaultEditing?: boolean | undefined;
  onEditingChange?: ((editing: boolean, details: InlineEditEditingDetails) => void) | undefined;
  /**
   * What saves beside Ctrl+Enter or Cmd+Enter: `"enter"` (a new line where there are several), and
   * `"blur"`, leaving the field, which InlineEditActions turns off. Default `["enter", "blur"]`.
   */
  submitOn?: readonly ("enter" | "blur")[] | undefined;
  /**
   * Selects the whole text when the field opens. Otherwise, and after saving failed, the caret is at
   * its end. Default `true`.
   */
  selectOnEdit?: boolean | undefined;
  /** Shown while there is no text, in the field too. Default `"Empty"`. */
  placeholder?: string | undefined;
  /** Lets Enter make a new line. Default `false`. */
  multiline?: boolean | undefined;
  /** Says what is wrong with a text, or gives nothing when it is fine. A wrong one isn't saved. */
  validate?: ((value: string) => string | null | undefined) | undefined;
  /** Takes the button out of use and dims the text. Default `false`. */
  disabled?: boolean | undefined;
  /** Shows the text alone. Default `false`. */
  readOnly?: boolean | undefined;
  /** The size of the text: Input's sizes, or `"inherit"` for that of the page around it, as in a heading. Default `"md"`. */
  size?: Size | undefined;
  /** The words it writes itself. */
  labels?: Partial<InlineEditLabels> | undefined;
}

export type InlineEditProps = Omit<PartProps<"div">, keyof InlineEditOwnProps> & InlineEditOwnProps;

/** What a control in an InlineEditControl works with. */
export interface InlineEditField {
  /** The text as it is being changed. */
  value: string;
  /** Changes it without saving. */
  setValue: (value: string) => void;
  /** Saves it, or the value it is given, and closes. */
  save: (value?: string) => void;
  /** Takes the change back and closes. After `save` it does nothing. */
  cancel: () => void;
  /** What names, describes and marks the control. Spread it on the one that takes the focus. */
  props: {
    "aria-label": string;
    "aria-describedby": string | undefined;
    "aria-invalid": true | undefined;
  };
}

interface InlineEditState extends InlineEditField {
  /** The saved text, or the one on its way. */
  shown: string;
  editing: boolean;
  sending: boolean;
  error: string | null;
  errorId: string;
  label: string;
  labels: InlineEditLabels;
  placeholder: string;
  multiline: boolean;
  savesOn: readonly ("enter" | "blur")[];
  disabled: boolean;
  readOnly: boolean;
  begin: () => void;
  /** For a field that was left. */
  leave: () => void;
  /** While InlineEditActions is there, leaving the field doesn't save. */
  addActions: () => () => void;
  field: MutableRefObject<HTMLElement | null>;
  trigger: MutableRefObject<HTMLButtonElement | null>;
}

const defaultLabels: InlineEditLabels = {
  edit: (label) => `Edit ${label}`,
  save: "Save",
  cancel: "Cancel",
  saving: "Saving",
  saved: "Saved",
  canceled: "Change taken back",
  failed: "That couldn't be saved. Try again.",
};

const InlineEditContext = createContext<InlineEditState | null>(null);

function useInlineEdit(name: string): InlineEditState {
  const state = useContext(InlineEditContext);
  if (!state) throw new Error(`Glowyx UI: ${name} must be used inside an InlineEdit.`);
  return state;
}

function messageOf(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : error;
  return typeof message === "string" && message ? message : fallback;
}

const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | null | undefined)?.then === "function";

const defaultSubmitOn = ["enter", "blur"] as const;

// Text and field share the font, the lines and the room around them, so that no letter moves when they
// change places. The room before the text reaches out of the column: the text lines up with what stands
// above and below it. Nothing scrolls sideways for what sticks out where reading starts.
// The side comes from the page and not from the language of the text: English on an Arabic page would
// stand at the right in the narrow box of the text and at the left in the wide one of the field.
const boxClasses = [
  "-ms-1.5 min-w-0 rounded-(--glowyx-inline-edit-radius,--theme(--radius-md)) py-1 ps-1.5 pe-8 [font:inherit] [letter-spacing:inherit]",
  "[text-align:-webkit-match-parent] supports-[text-align:match-parent]:[text-align:match-parent]",
];
const lineClasses = "whitespace-pre-wrap wrap-break-word [unicode-bidi:plaintext]";

const textSizes: Record<Size, string> = {
  sm: fieldClasses.text.sm,
  md: fieldClasses.text.md,
  lg: fieldClasses.text.lg,
  inherit: "",
};

/**
 * Text that turns into a field where it stands. Without children it is an InlineEditPreview and an
 * InlineEditInput.
 */
export const InlineEdit = forwardRef<HTMLElement, InlineEditProps>(function InlineEdit(
  {
    label,
    value: ownValue,
    defaultValue = "",
    onValueChange,
    onSave,
    editing: ownEditing,
    defaultEditing = false,
    onEditingChange,
    submitOn = defaultSubmitOn,
    selectOnEdit = true,
    placeholder = "Empty",
    multiline = false,
    validate,
    disabled = false,
    readOnly = false,
    size = "md",
    labels: ownLabels,
    children,
    ...props
  },
  forwardedRef,
) {
  const [value, setValue] = useControllableState({ value: ownValue, defaultValue, onValueChange });
  const [wanted, setEditing] = useControllableState<boolean, [details: InlineEditEditingDetails]>({
    value: ownEditing,
    defaultValue: defaultEditing,
    onValueChange: onEditingChange,
    name: "editing",
  });
  const editing = wanted && !disabled && !readOnly;
  /** What was typed, from the first key on. */
  const [draft, setDraft] = useState<string | null>(null);
  /** The text on its way to be saved. */
  const [sending, setSending] = useState<string | null>(null);
  /** What was saved, until the owner's value says so itself: it may come from a server again. */
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setSaved(null);
  }
  const shown = sending ?? saved ?? value;
  const text = draft ?? shown;

  const labels = useMemo(() => ({ ...defaultLabels, ...ownLabels }), [ownLabels]);
  const { announce, region } = useAnnounce({ delay: 150 });
  const errorId = useId();

  const root = useRef<HTMLElement | null>(null);
  const ref = useMergedRefs<HTMLElement>(root, forwardedRef);
  const field = useRef<HTMLElement | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  /** Whether there is something to save or to take back. False at once when either has happened. */
  const live = useRef(false);
  /**
   * Whether the focus follows when text and field change places. Without an answer it does unless it is
   * elsewhere on the page.
   */
  const follows = useRef<boolean | undefined>(undefined);
  const actions = useRef(0);

  const holdsFocus = () => {
    const { activeElement, body } = root.current?.ownerDocument ?? document;
    return activeElement === body || root.current?.contains(activeElement) === true;
  };

  const close = (reason: CloseReason) => {
    live.current = false;
    // Not asked where it is: it may be in the list of a Select, which is elsewhere on the page.
    follows.current = reason !== "blur";
    setError(null);
    setEditing(false, { reason });
  };
  const settle = (text: string) => {
    if (ownValue !== undefined && onSave) setSaved(text);
    setValue(text);
    announce(labels.saved);
  };
  const fail = (text: string, reason: unknown) => {
    const message = messageOf(reason, labels.failed);
    // Somebody who has gone on to something else isn't called back.
    follows.current = holdsFocus();
    setDraft(text);
    setError(message);
    announce(message);
    setEditing(true, { reason: "failed" });
  };

  const save = (next: string, reason: CloseReason) => {
    if (!live.current || sending !== null) return;
    if (next === shown) {
      setDraft(null);
      close(reason);
      return;
    }
    const problem = validate?.(next);
    if (problem) {
      setDraft(next);
      setError(problem);
      announce(problem);
      return;
    }
    let result: unknown;
    try {
      result = onSave?.(next);
    } catch (thrown) {
      fail(next, thrown);
      return;
    }
    close(reason);
    if (!isPromise(result)) {
      setDraft(null);
      settle(next);
      return;
    }
    setSending(next);
    announce(labels.saving);
    result.then(
      () => {
        setSending(null);
        setDraft(null);
        settle(next);
      },
      (thrown: unknown) => {
        setSending(null);
        fail(next, thrown);
      },
    );
  };

  const cancel = useStableCallback(() => {
    if (!live.current || sending !== null) return;
    if (text !== shown) announce(labels.canceled);
    setDraft(null);
    close("cancel");
  });
  const saveNow = useStableCallback((next?: string) =>
    save(typeof next === "string" ? next : text, "save"),
  );
  const leave = useStableCallback(() => {
    if (actions.current === 0 && submitOn.includes("blur")) save(text, "blur");
  });
  const begin = useStableCallback(() => {
    if (disabled || readOnly || sending !== null) return;
    follows.current = true;
    setDraft(null);
    setEditing(true, { reason: "edit" });
  });
  const change = useStableCallback((next: string) => {
    setDraft(next);
    setError(null);
  });
  const addActions = useStableCallback(() => {
    actions.current += 1;
    return () => {
      actions.current -= 1;
    };
  });

  // In every render: an owner who doesn't close it leaves something to save.
  useEffect(() => {
    live.current = editing;
  });
  // Closed by its owner: what was typed goes. Not while it is only out of use.
  if (!wanted && sending === null && draft !== null) setDraft(null);

  const was = useRef({ editing, wanted });
  useIsomorphicLayoutEffect(() => {
    const before = was.current;
    was.current = { editing, wanted };
    if (before.editing === editing) return;
    // Opened by the page, the field is what people want next. Back in use, it calls nobody back.
    const follow = follows.current ?? ((editing && !before.wanted) || holdsFocus());
    follows.current = undefined;
    if (!follow) return;
    if (!editing) {
      trigger.current?.focus();
      return;
    }
    const box = field.current;
    if (!box) return;
    const target = box.matches("textarea,input") ? box : tabbableIn(box)[0];
    if (!box.contains(box.ownerDocument.activeElement)) target?.focus();
    if (!(target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement)) return;
    // A text that couldn't be saved is mended, and not written anew.
    const whole = selectOnEdit && error === null;
    try {
      target.setSelectionRange(whole ? 0 : target.value.length, target.value.length);
    } catch {
      // An input for numbers or dates has no caret that a script can move.
    }
  }, [editing, wanted, selectOnEdit, error]);

  const state: InlineEditState = {
    value: text,
    setValue: change,
    save: saveNow,
    cancel,
    props: {
      "aria-label": label,
      "aria-describedby": error ? errorId : undefined,
      "aria-invalid": error ? true : undefined,
    },
    shown,
    editing,
    sending: sending !== null,
    error,
    errorId,
    label,
    labels,
    placeholder,
    multiline,
    savesOn: submitOn,
    disabled,
    readOnly,
    begin,
    leave,
    addActions,
    field,
    trigger,
  };

  return usePart(
    "div",
    "inline-edit",
    // relative holds the text for screen readers, or it would escape a box that scrolls.
    cn("relative flex min-w-0 flex-col text-foreground", textSizes[size]),
    {
      ...props,
      children: (
        <InlineEditContext.Provider value={state}>
          {children ?? (
            <>
              <InlineEditPreview />
              <InlineEditInput />
            </>
          )}
          {region}
        </InlineEditContext.Provider>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "data-size": size,
      "data-editing": editing ? "" : undefined,
      "data-disabled": disabled ? "" : undefined,
      "data-readonly": readOnly ? "" : undefined,
      "data-invalid": error ? "" : undefined,
      "aria-busy": sending !== null || undefined,
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (!editing || event.key !== "Escape" || event.defaultPrevented) return;
        if (event.nativeEvent.isComposing || event.keyCode === 229) return;
        event.preventDefault();
        // It ends the change, and not the dialog around it.
        event.stopPropagation();
        cancel();
      },
    },
  );
});

export interface InlineEditPreviewOwnProps {
  /** Shows the text in another form, such as a badge or a date. An empty text shows the placeholder. */
  children?: ((value: string) => ReactNode) | undefined;
}

export type InlineEditPreviewProps = Omit<PartProps<"span">, "children"> &
  InlineEditPreviewOwnProps;

/** What answers a press by itself. */
const interactive = "a,button,input,select,textarea,label,summary,[tabindex],[role=button]";

/**
 * The text, and the button that edits it. All props go to the text: `render={<h2 />}` makes it a
 * heading.
 */
export const InlineEditPreview = forwardRef<HTMLElement, InlineEditPreviewProps>(
  function InlineEditPreview({ children, ...props }, ref) {
    const edit = useInlineEdit("InlineEditPreview");
    const { shown, sending, disabled, readOnly, label, labels, trigger, begin } = edit;
    const spins = useSteadyPending(sending);
    const still = disabled || readOnly || sending;
    const text = usePart(
      "span",
      "inline-edit-text",
      cn(
        // A heading of a page without Tailwind has a size and a margin of its own.
        "m-0 block [font:inherit] [letter-spacing:inherit]",
        lineClasses,
        shown === "" && "text-muted-foreground",
      ),
      {
        ...props,
        children: shown === "" ? edit.placeholder : children ? children(shown) : shown,
      },
      ref,
      { "data-empty": shown === "" ? "" : undefined },
    );
    if (edit.editing) return null;

    const onClick = (event: MouseEvent<HTMLElement>) => {
      const preview = event.currentTarget;
      const target = event.target as Element;
      const taken = target.closest(interactive);
      if (still || event.defaultPrevented || (taken && preview.contains(taken))) return;
      // Somebody has marked a part of it, to copy it.
      const selection = preview.ownerDocument.getSelection();
      if (selection && !selection.isCollapsed && preview.contains(selection.anchorNode)) return;
      begin();
    };

    return (
      // biome-ignore lint/a11y/noStaticElementInteractions: the button does the same for keys and screen readers
      // biome-ignore lint/a11y/useKeyWithClickEvents: the button does the same for keys and screen readers
      <div
        data-slot="inline-edit-preview"
        aria-disabled={disabled || undefined}
        className={cn(
          "group/inline-edit relative w-fit max-w-[calc(100%+0.375rem)] transition-colors duration-150 motion-reduce:transition-none",
          boxClasses,
          !still && "cursor-text hover:bg-muted",
          disabled &&
            "opacity-50 forced-colors:text-[GrayText] forced-colors:opacity-100 [&_[data-disabled]]:opacity-100",
        )}
        onClick={onClick}
      >
        {text}
        {!readOnly && (
          <button
            ref={trigger}
            type="button"
            data-slot="inline-edit-trigger"
            aria-label={labels.edit(label)}
            disabled={disabled}
            // Not disabled while it saves: it would lose the focus that has just come back to it.
            aria-disabled={sending || undefined}
            className={cn(
              // On the first line, whatever its height.
              "absolute end-1 top-[calc(0.25rem+(1lh-1.5rem)/2)] flex size-6 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-md border-0 bg-transparent p-0 text-muted-foreground [font:inherit]",
              "transition-[color,opacity] duration-150 motion-reduce:transition-none [&>svg]:size-3.5",
              "hover:text-foreground focus-visible:opacity-100 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
              // Where nothing can hover it always shows, and in place of it the spinner.
              !spins &&
                "opacity-0 pointer-coarse:opacity-100 group-hover/inline-edit:opacity-100 forced-colors:opacity-100",
              "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) aria-disabled:cursor-progress print:hidden",
            )}
            onClick={begin}
            onKeyDown={(event) => {
              // The Enter that saved and is still held down.
              if (event.key === "Enter" && event.repeat) event.preventDefault();
            }}
          >
            {spins ? (
              <LoaderCircleIcon
                aria-hidden="true"
                data-slot="inline-edit-spinner"
                className="animate-spin motion-reduce:animate-none"
              />
            ) : (
              <PencilIcon aria-hidden="true" data-slot="inline-edit-icon" />
            )}
          </button>
        )}
      </div>
    );
  },
);

/** The error below a field. */
function InlineEditError() {
  const { error, errorId } = useInlineEdit("InlineEditError");
  if (!error) return null;
  return (
    <p
      id={errorId}
      data-slot="inline-edit-error"
      className="m-0 pt-1.5 font-normal text-destructive text-sm tracking-normal wrap-break-word forced-colors:font-semibold"
    >
      {error}
    </p>
  );
}

export type InlineEditInputProps = Omit<
  PartProps<"textarea">,
  "value" | "defaultValue" | "children" | "rows" | "cols" | "disabled"
>;

/**
 * The field in the place of the text. It is as high as its text, also without `multiline`, since a long
 * title takes two lines on a phone.
 */
export const InlineEditInput = forwardRef<HTMLTextAreaElement, InlineEditInputProps>(
  function InlineEditInput(props, forwardedRef) {
    const edit = useInlineEdit("InlineEditInput");
    const { value, multiline, savesOn, editing } = edit;
    const ref = useMergedRefs<HTMLTextAreaElement>(
      edit.field as MutableRefObject<HTMLTextAreaElement | null>,
      forwardedRef,
    );
    const box = usePart(
      "textarea",
      "inline-edit-input",
      cn(
        "absolute inset-0 m-0 block size-full resize-none overflow-hidden border-0 bg-background text-inherit",
        "rounded-(--glowyx-inline-edit-radius,--theme(--radius-md)) py-1 ps-1.5 pe-8 [font:inherit] [letter-spacing:inherit] [text-align:inherit]",
        lineClasses,
        // The frame is drawn outside, where it takes no room from the letters.
        "outline-1 outline-input",
        "focus-visible:outline-ring focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
        "aria-invalid:outline-destructive aria-invalid:ring-(length:--glowyx-ring-width,3px) aria-invalid:ring-destructive/25 aria-invalid:focus-visible:ring-destructive",
        "forced-colors:aria-invalid:outline-2 forced-colors:aria-invalid:outline-dashed",
        fieldClasses.typing,
      ),
      props,
      ref as ForwardedRef<HTMLElement>,
      {
        rows: 1,
        value,
        placeholder: edit.placeholder,
        enterKeyHint: multiline || !savesOn.includes("enter") ? undefined : "done",
        ...edit.props,
        onChange: (event: FormEvent<HTMLTextAreaElement>) => {
          const next = event.currentTarget.value;
          // Pasted from a letter, a title may bring line breaks. A row of spaces is tried from its first.
          edit.setValue(multiline ? next : next.replace(/(?<!\s)\s*\n\s*/g, " "));
        },
        onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => {
          if (event.key !== "Enter" || event.defaultPrevented) return;
          if (event.nativeEvent.isComposing || event.keyCode === 229) return;
          const saves = isSubmitKey(event, multiline ? "mod-enter" : "enter");
          const byKeys = event.ctrlKey || event.metaKey;
          if (!multiline || saves) event.preventDefault();
          if (saves && (byKeys || savesOn.includes("enter"))) edit.save();
        },
        onBlur: (event: FocusEvent<HTMLTextAreaElement>) => {
          const { currentTarget: field, relatedTarget } = event;
          // Another window has the focus now, and this field when people come back.
          if (field.ownerDocument.activeElement === field) return;
          if (field.closest("[data-slot=inline-edit]")?.contains(relatedTarget)) return;
          edit.leave();
        },
      },
    );
    if (!editing) return null;
    return (
      <>
        <div data-slot="inline-edit-field" className={cn("relative", boxClasses)}>
          {/* Gives the field its height, in every browser and before any script has measured. */}
          <span
            aria-hidden="true"
            data-slot="inline-edit-size"
            className={cn("invisible block", lineClasses)}
          >
            {`${value || edit.placeholder}\u200b`}
          </span>
          {box}
        </div>
        <InlineEditError />
      </>
    );
  },
);

export interface InlineEditControlOwnProps {
  /** Draws the control, from what it needs to know. */
  children: (field: InlineEditField) => ReactNode;
}

export type InlineEditControlProps = Omit<PartProps<"div">, "children"> & InlineEditControlOwnProps;

/** Holds another control than a text box, such as a Select or an input for a date. */
export const InlineEditControl = forwardRef<HTMLElement, InlineEditControlProps>(
  function InlineEditControl({ children, ...props }, forwardedRef) {
    const edit = useInlineEdit("InlineEditControl");
    const { value, setValue, save, cancel, props: names } = edit;
    const ref = useMergedRefs<HTMLElement>(edit.field, forwardedRef);
    const control = usePart(
      "div",
      "inline-edit-control",
      "min-w-0",
      {
        ...props,
        children: edit.editing && children({ value, setValue, save, cancel, props: names }),
      },
      ref as ForwardedRef<HTMLElement>,
    );
    if (!edit.editing) return null;
    return (
      <>
        {control}
        <InlineEditError />
      </>
    );
  },
);

export type InlineEditActionsProps = PartProps<"div">;

/**
 * A row below the field while it is open: InlineEditSubmit and InlineEditCancel, unless you give it
 * others. With it, leaving the field saves nothing.
 */
export const InlineEditActions = forwardRef<HTMLElement, InlineEditActionsProps>(
  function InlineEditActions({ children, ...props }, ref) {
    const { editing, addActions } = useInlineEdit("InlineEditActions");
    useEffect(() => addActions(), [addActions]);
    const row = usePart(
      "div",
      "inline-edit-actions",
      "flex flex-wrap justify-end gap-1.5 pt-2",
      {
        ...props,
        children: children ?? (
          <>
            <InlineEditSubmit />
            <InlineEditCancel />
          </>
        ),
      },
      ref,
    );
    return editing ? row : null;
  },
);

export type InlineEditSubmitProps = Partial<Omit<IconButtonProps, "type">>;

/** Saves the change. */
export const InlineEditSubmit = forwardRef<HTMLElement, InlineEditSubmitProps>(
  function InlineEditSubmit({ children, onClick, ...props }, ref) {
    const { labels, save } = useInlineEdit("InlineEditSubmit");
    return (
      <IconButton
        ref={ref}
        data-slot="inline-edit-submit"
        variant="default"
        size="sm"
        shape="square"
        label={labels.save}
        {...props}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) save();
        }}
      >
        {children ?? <CheckIcon />}
      </IconButton>
    );
  },
);

export type InlineEditCancelProps = InlineEditSubmitProps;

/** Takes the change back. */
export const InlineEditCancel = forwardRef<HTMLElement, InlineEditCancelProps>(
  function InlineEditCancel({ children, onClick, ...props }, ref) {
    const { labels, cancel } = useInlineEdit("InlineEditCancel");
    return (
      <IconButton
        ref={ref}
        data-slot="inline-edit-cancel"
        variant="outline"
        size="sm"
        shape="square"
        label={labels.cancel}
        {...props}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) cancel();
        }}
      >
        {children ?? <XIcon />}
      </IconButton>
    );
  },
);
