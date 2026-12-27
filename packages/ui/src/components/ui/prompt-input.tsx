"use client";

import { cn } from "cn";
import { PaperclipIcon } from "lucide-react";
import {
  type ClipboardEvent,
  type CSSProperties,
  createContext,
  type FormEvent,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type MutableRefObject,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useRemembered } from "../../hooks/use-remembered.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { fieldClasses } from "../../lib/field-styles.js";
import { acceptsFile } from "../../lib/file-rules.js";
import { isApple } from "../../lib/hotkey.js";
import { letterOf } from "../../lib/key-letter.js";
import { observeSize } from "../../lib/observe-size.js";
import type { ChatStatus } from "../../lib/run-status.js";
import { isSubmitKey, type SubmitOn } from "../../lib/submit-key.js";
import { SendStopIcon } from "../icons/send-stop-icon.js";
import { IconButton, type IconButtonProps } from "./icon-button.js";

type Size = "sm" | "md" | "lg";

export interface PromptInputMessage {
  /** What was written, without blank lines before it and blanks after it. */
  text: string;
}

export interface PromptInputFilesDetails {
  /** Where they come from. A long text that became a file is a `"paste"` too. */
  source: "dialog" | "drop" | "paste";
  /** The files that `accept` doesn't allow, and folders. Say so: nobody else does. */
  rejected: File[];
}

export interface PromptInputChangeDetails {
  /**
   * Why the text changed: typed, put in by `usePromptInput`, cleared after sending, given back after
   * a failure, brought back from a draft, or set back with the form.
   */
  reason: "input" | "insert" | "submit" | "restore" | "draft" | "reset";
}

export interface PromptInputOwnProps {
  /** The text, when you keep it yourself. It then clears when you clear it. */
  value?: string | undefined;
  /** The text to begin with. Default `""`. */
  defaultValue?: string | undefined;
  onValueChange?: ((value: string, details: PromptInputChangeDetails) => void) | undefined;
  /**
   * Called to send. The box empties itself afterwards, unless you keep the `value`. Return `false`, or
   * a promise that gives `false` or rejects, when it couldn't be sent: the text comes back, unless
   * something new was typed.
   */
  onSubmit?:
    | ((message: PromptInputMessage, event: FormEvent<HTMLFormElement>) => unknown)
    | undefined;
  /** Where the conversation is. While it is `"submitted"` or `"streaming"`, people can go on typing. Default `"idle"`. */
  status?: ChatStatus | undefined;
  /** Stops the answer. With it, Send becomes Stop while one runs. */
  onStop?: (() => void) | undefined;
  /**
   * `"enter"`: Enter sends, and Shift+Enter makes a new line. `"mod-enter"`: only Ctrl+Enter or
   * Cmd+Enter sends, for long texts. Default `"enter"`.
   */
  submitOn?: SubmitOn | undefined;
  /** Lets people send while an answer runs. Default `false`. */
  canQueue?: boolean | undefined;
  /** Lets people send without a text, as when a file is attached. Default `false`. */
  allowEmpty?: boolean | undefined;
  /** Takes the whole box out of use. While an answer runs, set `status` instead. Default `false`. */
  disabled?: boolean | undefined;
  /** `"outline"` has a border, `"soft"` a quiet fill, `"elevated"` floats over the page. Default `"outline"`. */
  variant?: "outline" | "soft" | "elevated" | undefined;
  /** The size of the text and the room around it. Default `"md"`. */
  size?: Size | undefined;
  /** Called with files that were chosen, dropped or pasted. Without it, the box takes none. */
  onFiles?: ((files: File[], details: PromptInputFilesDetails) => void) | undefined;
  /** What an input's `accept` holds: `"image/*,.pdf"`. It holds for dropped and pasted files too. */
  accept?: string | undefined;
  /** Takes files that are dropped anywhere on the page. Default `false`. */
  dropOnPage?: boolean | undefined;
  /** From how many letters on a pasted text goes to `onFiles` as a text file. */
  pasteAsFileFrom?: number | undefined;
  /** The name of that file. Default `"Pasted text.txt"`. */
  pastedFileName?: string | undefined;
  /**
   * Called when somebody takes such a paste back with Undo, and its text goes into the box: take the
   * file out of your list. Without it, Undo leaves the file alone.
   */
  onPasteUndo?: ((file: File) => void) | undefined;
  /** Keeps unsent text in this tab under this name and brings it back: the id of the chat. */
  draftKey?: string | undefined;
  /** The name of the form, for screen readers. Default `"Prompt"`. */
  label?: string | undefined;
}

export type PromptInputProps = Omit<
  PartProps<"form">,
  keyof PromptInputOwnProps | "action" | "method"
> &
  PromptInputOwnProps;

export interface UsePromptInputReturn {
  /** What is in the box. */
  text: string;
  status: ChatStatus;
  disabled: boolean;
  /** Puts another text into the box, with the caret at its end. */
  setText: (text: string) => void;
  /**
   * Puts a text in at the caret, in place of what is selected. `spaced` adds a space before and after
   * where two words would touch, as for words that were spoken.
   */
  insertText: (text: string, options?: { spaced?: boolean | undefined }) => void;
  /** Gives the text box the focus. */
  focus: () => void;
  /** Opens the file dialog, or with `capture` the camera of a phone. Call it in a click. */
  openFiles: (options?: OpenFilesOptions) => void;
}

interface OpenFilesOptions {
  /** Instead of the `accept` of the PromptInput. */
  accept?: string | undefined;
  capture?: "user" | "environment" | undefined;
}

interface PromptState extends UsePromptInputReturn {
  size: Size;
  submitOn: SubmitOn;
  /** Whether a press on Send would send. */
  canSend: boolean;
  /** Stops the answer that runs, if one can be stopped now. */
  stop: (() => void) | undefined;
  textarea: MutableRefObject<HTMLTextAreaElement | null>;
  type: (text: string) => void;
  /** Takes what is pasted as files. Says whether it did. */
  paste: (data: DataTransfer) => boolean;
  /** Takes back a paste that became a file. Says whether there was one. */
  undoPaste: () => boolean;
}

const PromptContext = createContext<PromptState | null>(null);

function usePrompt(name: string): PromptState {
  const state = useContext(PromptContext);
  if (!state) throw new Error(`Glowyx UI: ${name} must be used inside a PromptInput.`);
  return state;
}

/** Reads and changes the prompt from inside a PromptInput, as for suggestions and dictation. */
export function usePromptInput(): UsePromptInputReturn {
  const { text, status, disabled, setText, insertText, focus, openFiles } =
    usePrompt("usePromptInput");
  return { text, status, disabled, setText, insertText, focus, openFiles };
}

/** Whether two texts would run together: letters on both sides, of a script that has spaces. */
const wouldTouch = (before: string, after: string) =>
  /[^\s([{«„“‘¿¡/@#-]$/u.test(before) &&
  /^[\p{L}\p{N}]/u.test(after) &&
  !/\p{sc=Han}|\p{sc=Hiragana}|\p{sc=Katakana}|\p{sc=Thai}|\p{sc=Lao}|\p{sc=Khmer}|\p{sc=Myanmar}/u.test(
    before.slice(-1) + after.charAt(0),
  );

/**
 * Whether the files of a paste only picture its text, as with cells of a spreadsheet. A file that is
 * copied in a file manager brings its name as text, and then the file is meant.
 */
function isPictureOfText(files: readonly File[], data: DataTransfer): boolean {
  const text = data.getData("text/plain").trim();
  if (!text) return false;
  return !text.split(/[\r\n]+/).every((line) => files.some(({ name }) => line.endsWith(name)));
}

/** A dropped folder comes as a file that nobody can read. */
function foldersIn(data: DataTransfer): Set<File | null> {
  const folders = [...data.items].filter((item) => item.webkitGetAsEntry?.()?.isDirectory);
  return new Set(folders.map((item) => item.getAsFile()));
}

/** Send, where its owner has taken it out of use, as while a file goes up. Enter then doesn't send either. */
const sendIsOff =
  "[data-slot=prompt-input-submit]:is(:disabled,[aria-disabled=true],[data-disabled])";

const interactive =
  "a,button,input,select,textarea,label,summary,img,video,audio,[tabindex],[role],[contenteditable]";

const frameClasses = {
  base: [
    "group/prompt-input relative flex w-full min-w-0 cursor-text flex-col border text-foreground",
    "transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
    "data-[status=error]:border-destructive",
    "has-[textarea:focus-visible]:border-ring has-[textarea:focus-visible]:ring-(length:--glowyx-ring-width,3px) has-[textarea:focus-visible]:ring-ring",
    "has-aria-invalid:border-destructive has-aria-invalid:ring-(length:--glowyx-ring-width,3px) has-aria-invalid:ring-destructive/25",
    "has-[textarea[aria-invalid=true]:focus-visible]:ring-destructive",
    "data-dragging:border-primary data-dragging:border-dashed data-dragging:bg-[color-mix(in_oklab,var(--primary)_8%,var(--card))]",
    // By its text box, which a `<fieldset disabled>` takes out of use too.
    "has-[textarea:disabled]:cursor-(--glowyx-cursor-disabled,not-allowed) has-[textarea:disabled]:opacity-50",
    // What is dimmed as a whole isn't dimmed again in its parts.
    "has-[textarea:disabled]:[&_[data-slot][data-disabled]]:opacity-100",
    "forced-colors:has-[textarea:disabled]:border-[GrayText] forced-colors:has-[textarea:disabled]:opacity-100",
  ].join(" "),
  variant: {
    outline: "border-input bg-card shadow-xs",
    // The hover of a ghost button is `muted` too, and would be lost on the fill.
    soft: "border-transparent bg-muted [&>[data-slot=prompt-input-toolbar]]:[--muted:color-mix(in_oklab,var(--secondary)_90%,var(--foreground))]",
    elevated: [
      "border-input bg-card [--glowyx-prompt-input-shadow:var(--popup-shadow,0_12px_32px_oklch(0.18_0.02_265_/_0.2))]",
      "shadow-[shadow:var(--glowyx-prompt-input-shadow)]",
      "has-[textarea:focus-visible]:shadow-[shadow:var(--glowyx-prompt-input-shadow),0_0_2.5rem_color-mix(in_oklab,var(--glow-1,transparent)_calc(var(--glow-dark,0)*30%),transparent)]",
    ].join(" "),
  },
  size: {
    sm: "rounded-(--glowyx-prompt-input-radius,--theme(--radius-lg))",
    md: "rounded-(--glowyx-prompt-input-radius,--theme(--radius-xl))",
    lg: "rounded-(--glowyx-prompt-input-radius,calc(var(--radius)*1.5))",
  },
};

/**
 * The box people write to an assistant in: a form with a PromptInputTextarea, and below it a
 * PromptInputToolbar with a PromptInputSubmit.
 */
export const PromptInput = forwardRef<HTMLFormElement, PromptInputProps>(function PromptInput(
  {
    value,
    defaultValue = "",
    onValueChange,
    onSubmit,
    status = "idle",
    onStop,
    submitOn = "enter",
    canQueue = false,
    allowEmpty = false,
    disabled = false,
    variant = "outline",
    size = "md",
    onFiles,
    accept,
    dropOnPage = false,
    pasteAsFileFrom,
    pastedFileName = "Pasted text.txt",
    onPasteUndo,
    draftKey,
    label = "Prompt",
    children,
    ...props
  },
  forwardedRef,
) {
  const [text, change] = useControllableState<string, [PromptInputChangeDetails]>({
    value,
    defaultValue,
    onValueChange,
  });
  const active = status === "submitted" || status === "streaming";
  const canSend = !disabled && (allowEmpty || text.trim() !== "") && (!active || canQueue);

  const form = useRef<HTMLFormElement | null>(null);
  const ref = useMergedRefs<HTMLFormElement>(form, forwardedRef);
  const textarea = useRef<HTMLTextAreaElement | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  /** What the open dialog allows, where it isn't `accept`. */
  const pickerAccept = useRef<string | undefined>(undefined);
  /** A paste that became a file and can still be taken back. */
  const pasted = useRef<{ file: File; text: string } | null>(null);
  /** A text that was put in and isn't in the box yet, and where the caret belongs in it. */
  const placed = useRef<{ text: string; caret: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const draft = useDraftText(draftKey, text, textarea, (next) => change(next, { reason: "draft" }));

  useIsomorphicLayoutEffect(() => {
    const last = placed.current;
    placed.current = null;
    // An owner may have kept another text, whose caret is where it was.
    if (last?.text === text) textarea.current?.setSelectionRange(last.caret, last.caret);
  });

  const place = (next: string, caret: number) => {
    pasted.current = null;
    placed.current = { text: next, caret };
    change(next, { reason: "insert" });
  };

  const setText = useStableCallback((next: string) => {
    if (next !== (placed.current?.text ?? text)) place(next, next.length);
  });

  const insertText = useStableCallback<
    [text: string, options?: { spaced?: boolean | undefined }],
    void
  >((piece, { spaced = false } = {}) => {
    const box = textarea.current;
    const waiting = placed.current?.text === text ? null : placed.current;
    // The box counts a line end of Windows as one letter, and has what was typed a moment ago.
    const now = waiting?.text ?? box?.value ?? text;
    const before = now.slice(0, waiting?.caret ?? box?.selectionStart);
    const after = now.slice(waiting?.caret ?? box?.selectionEnd ?? now.length);
    let added = piece;
    if (spaced && wouldTouch(before, piece)) added = ` ${added}`;
    if (spaced && wouldTouch(piece, after)) added = `${added} `;
    if (added === "" && before + after === now) return;
    // As if it were typed, so that Undo takes it out again. It needs the focus, and only this old
    // call can do it.
    const command = added === "" ? "delete" : "insertText";
    if (!waiting && box?.matches(":focus") && document.execCommand?.(command, false, added)) return;
    place(before + added + after, before.length + added.length);
  });

  const take = (
    files: readonly File[],
    source: PromptInputFilesDetails["source"],
    allowed = accept,
    folders?: Set<File | null>,
  ) => {
    if (files.length === 0) return;
    const fits = (file: File) => !folders?.has(file) && acceptsFile(file, allowed);
    onFiles?.(files.filter(fits), { source, rejected: files.filter((file) => !fits(file)) });
  };

  const openFiles = useStableCallback(({ accept: own, capture }: OpenFilesOptions = {}) => {
    const input = picker.current;
    if (!input || disabled) return;
    pickerAccept.current = own;
    input.accept = own ?? accept ?? "";
    if (capture) input.setAttribute("capture", capture);
    else input.removeAttribute("capture");
    input.click();
  });

  const paste = useStableCallback((data: DataTransfer) => {
    if (!onFiles) return false;
    const files = [...data.files];
    if (files.length > 0) {
      if (isPictureOfText(files, data)) return false;
      take(files, "paste");
      return true;
    }
    const long = data.getData("text/plain");
    if (pasteAsFileFrom === undefined || long.length < Math.max(1, pasteAsFileFrom)) return false;
    const file = new File([long], pastedFileName, { type: "text/plain" });
    if (!acceptsFile(file, accept)) return false;
    pasted.current = { file, text: long };
    take([file], "paste");
    return true;
  });

  const undoPaste = useStableCallback(() => {
    const last = pasted.current;
    if (!last || !onPasteUndo) return false;
    pasted.current = null;
    insertText(last.text);
    onPasteUndo(last.file);
    return true;
  });

  const type = useStableCallback((next: string) => {
    pasted.current = null;
    placed.current = null;
    change(next, { reason: "input" });
  });

  const focus = useStableCallback(() => textarea.current?.focus());
  const stopNow = useStableCallback(onStop);
  const stop = active && onStop && !disabled ? stopNow : undefined;

  const drop = useStableCallback((data: DataTransfer) =>
    take([...data.files], "drop", accept, foldersIn(data)),
  );
  const takesFiles = onFiles !== undefined && !disabled;
  useEffect(() => {
    if (!form.current || !takesFiles) return;
    const { ownerDocument } = form.current;
    return listenForFiles(dropOnPage ? ownerDocument : form.current, ownerDocument, {
      setDragging,
      drop,
    });
  }, [takesFiles, dropOnPage, drop]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    // A form in a dialog that a button of the toolbar opened bubbles up to here, in React.
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    if (!canSend) return;
    pasted.current = null;
    const sent = text;
    const result = onSubmit?.({ text: sent.replace(/^(?:[^\S\n]*\n)+/, "").trimEnd() }, event);
    if (value !== undefined || result === false) return;
    change("", { reason: "submit" });
    if (typeof (result as PromiseLike<unknown> | undefined)?.then !== "function") return;
    const giveBack = draft.returnTo(sent, () => change(sent, { reason: "restore" }));
    Promise.resolve(result).then(
      (answer) => {
        if (answer === false) giveBack();
      },
      (error: unknown) => {
        giveBack();
        // As without us: whoever watches for errors that nobody caught hears of it.
        throw error;
      },
    );
  };

  const actions = useMemo(
    () => ({ setText, insertText, focus, openFiles, type, paste, undoPaste }),
    [setText, insertText, focus, openFiles, type, paste, undoPaste],
  );
  const state = useMemo<PromptState>(
    () => ({ text, status, disabled, size, submitOn, canSend, stop, textarea, ...actions }),
    [text, status, disabled, size, submitOn, canSend, stop, actions],
  );

  return usePart(
    "form",
    "prompt-input",
    cn(frameClasses.base, frameClasses.variant[variant], frameClasses.size[size]),
    {
      ...props,
      children: (
        <PromptContext.Provider value={state}>
          {children}
          {onFiles && (
            <input
              ref={picker}
              type="file"
              hidden
              multiple
              data-slot="prompt-input-files"
              onChange={(event) => {
                const files = [...(event.currentTarget.files ?? [])];
                // Or the same file couldn't be chosen again.
                event.currentTarget.value = "";
                take(files, "dialog", pickerAccept.current);
              }}
            />
          )}
        </PromptContext.Provider>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "aria-label": label,
      "data-variant": variant,
      "data-size": size,
      "data-status": status,
      "data-dragging": dragging ? "" : undefined,
      "data-disabled": disabled ? "" : undefined,
      onSubmit: submit,
      onReset: (event: FormEvent<HTMLFormElement>) => {
        if (event.target === event.currentTarget && !event.defaultPrevented)
          change(defaultValue, { reason: "reset" });
      },
      // A press on the empty frame is meant for the text, and leaves the focus there.
      onMouseDown: (event: MouseEvent<HTMLFormElement>) => {
        const target = event.target as Element;
        if (event.button !== 0 || !event.currentTarget.contains(target)) return;
        const control = target.closest(interactive);
        if (control && control !== event.currentTarget && event.currentTarget.contains(control))
          return;
        event.preventDefault();
        focus();
      },
    },
  );
});

/** Watches for files that are dragged over `target`. */
function listenForFiles(
  target: Document | HTMLElement,
  page: Document,
  on: { setDragging: (dragging: boolean) => void; drop: (data: DataTransfer) => void },
): () => void {
  /** What the pointer entered last: moving on from there to a child fires a leaving, too. */
  let inside: EventTarget | null = null;
  /** A picture of the page itself says that it is a file. */
  let own = false;
  const hasFiles = ({ dataTransfer }: DragEvent) => !own && dataTransfer?.types.includes("Files");
  const setOwn = (type: string) => {
    own = type === "dragstart";
  };
  const end = () => {
    inside = null;
    on.setDragging(false);
  };
  const listeners: [EventTarget, string, (event: DragEvent) => void][] = [
    [page, "dragstart", (event) => setOwn(event.type)],
    [page, "dragend", (event) => setOwn(event.type)],
    [
      target,
      "dragenter",
      (event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        inside = event.target;
        on.setDragging(true);
      },
    ],
    [
      target,
      "dragover",
      (event) => {
        if (!hasFiles(event) || event.defaultPrevented) return;
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
      },
    ],
    [target, "dragleave", (event) => event.target === inside && end()],
    [
      target,
      "drop",
      (event) => {
        end();
        // Something inside may have taken them already.
        if (!event.dataTransfer || !hasFiles(event) || event.defaultPrevented) return;
        event.preventDefault();
        on.drop(event.dataTransfer);
      },
    ],
  ];
  for (const [at, name, listener] of listeners)
    at.addEventListener(name, listener as EventListener);
  return () => {
    end();
    for (const [at, name, listener] of listeners)
      at.removeEventListener(name, listener as EventListener);
  };
}

const isText = (raw: unknown) => (typeof raw === "string" ? raw : undefined);

/**
 * Keeps the unsent text of each chat in the tab's storage. It is put back after the first render, and
 * never over something typed. Another key is another chat, with the text that was left there.
 */
function useDraftText(
  key: string | undefined,
  text: string,
  textarea: MutableRefObject<HTMLTextAreaElement | null>,
  bringBack: (text: string) => void,
) {
  const stored = useRemembered<string>(key && `glowyx-prompt-${key}`, {
    defaultValue: "",
    store: "session",
    parse: isText,
  });
  const last = useRef<{
    key: string | undefined;
    /** Whether the storage has been read. */
    known: boolean;
    /** What stood in the box then, and what should by now: something may have been put back. */
    seen: string;
    text: string;
    /** Whether somebody has typed before the storage was read. */
    typed: boolean;
  } | null>(null);
  useIsomorphicLayoutEffect(() => {
    const before = last.current;
    // What was put back isn't in the box yet.
    if (before && before.key === key && before.text !== before.seen && text === before.seen) return;
    // What was typed before the page was hydrated is in the box, and React doesn't know of it.
    const now = before ? text : (textarea.current?.value ?? text);
    const typed = now !== (before?.text ?? text) || (before?.typed === true && !before.known);
    const known = key === undefined || stored.known;
    const next = { key, known, seen: text, text: now, typed };
    last.current = next;
    if (known) {
      const isNew = !before?.known || before.key !== key;
      const hasLeft = isNew && before?.known === true && before.key !== undefined;
      if (isNew && !typed && (stored.value || hasLeft)) next.text = stored.value;
      else if (key !== undefined && (typed || (isNew && before?.known))) {
        if (now) stored.setValue(now);
        else stored.forget();
      }
    }
    if (next.text !== text) bringBack(next.text);
  });

  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  return {
    /** How a text that couldn't be sent comes back to where it was written, also when people have moved on. */
    returnTo: (sent: string, here: () => void) => () => {
      if (mounted.current && last.current?.key === key) {
        if (last.current?.text === "") here();
      } else if (key !== undefined) stored.setValue((newer) => newer || sent);
    },
  };
}

export interface PromptInputTextareaOwnProps {
  /** Its name for screen readers. Default `"Message"`. */
  label?: string | undefined;
  /** How many lines it shows when it is empty. Default `1`. */
  minRows?: number | undefined;
  /** How many lines it grows to before it scrolls. Default `8`. */
  maxRows?: number | undefined;
  /**
   * What Enter does, for screen readers. Default `"Enter sends, Shift+Enter makes a new line."`, or
   * with `submitOn="mod-enter"` which keys send. `null` leaves it out.
   */
  submitHint?: string | null | undefined;
}

export type PromptInputTextareaProps = PromptInputTextareaOwnProps &
  Omit<PartProps<"textarea">, "value" | "defaultValue" | "rows" | "children">;

const textSizes: Record<Size, string> = {
  sm: "px-3 [--glowyx-prompt-input-pad:0.5rem]",
  md: "px-4 [--glowyx-prompt-input-pad:0.75rem]",
  lg: "px-5 [--glowyx-prompt-input-pad:1rem]",
};

/** Browsers that can't size a text box by its content yet have it measured. */
const sizesItself = () =>
  typeof CSS !== "undefined" && CSS.supports?.("field-sizing", "content") === true;

function fit(box: HTMLTextAreaElement) {
  const frame = box.parentElement;
  // The frame keeps its height meanwhile, or a chat that is scrolled to its end would jump.
  if (frame) frame.style.minHeight = `${frame.offsetHeight}px`;
  box.style.height = "auto";
  const { scrollHeight } = box;
  if (scrollHeight > 0) box.style.height = `${scrollHeight}px`;
  if (frame) frame.style.minHeight = "";
}

/** The text. It grows with its lines up to `maxRows`, and then scrolls. */
export const PromptInputTextarea = forwardRef<HTMLTextAreaElement, PromptInputTextareaProps>(
  function PromptInputTextarea(
    {
      label = "Message",
      minRows = 1,
      maxRows = 8,
      submitHint,
      disabled: ownDisabled,
      style,
      "aria-describedby": describedBy,
      ...props
    },
    forwardedRef,
  ) {
    const prompt = usePrompt("PromptInputTextarea");
    const { text, size, submitOn, textarea, type, paste, undoPaste } = prompt;
    const ref = useMergedRefs<HTMLTextAreaElement>(textarea, forwardedRef);
    const hintId = useId();
    const apple = useHydrated() && isApple();
    const hint =
      submitHint === undefined
        ? submitOn === "enter"
          ? "Enter sends, Shift+Enter makes a new line."
          : `${apple ? "Command" : "Control"}+Enter sends.`
        : submitHint;
    /** Set while the Enter that sent is held down. */
    const held = useRef(false);

    // Each of them changes its height.
    useIsomorphicLayoutEffect(() => {
      if (textarea.current && !sizesItself()) fit(textarea.current);
    }, [text, size, minRows, maxRows, textarea]);
    useEffect(() => {
      const box = textarea.current;
      if (!box || sizesItself()) return;
      let last: number | undefined;
      return observeSize(box, ({ width }) => {
        if (last !== undefined && width !== last) fit(box);
        last = width;
      });
    }, [textarea]);

    const box = usePart(
      "textarea",
      "prompt-input-textarea",
      cn(
        "field-sizing-content block w-full min-w-0 shrink-0 resize-none overflow-y-auto border-0 bg-transparent py-(--glowyx-prompt-input-pad)",
        "min-h-[calc(var(--glowyx-prompt-input-min)*1lh+2*var(--glowyx-prompt-input-pad))] max-h-[calc(var(--glowyx-prompt-input-max)*1lh+2*var(--glowyx-prompt-input-pad))]",
        // Each line goes the way of its own language: Arabic on an English page, and the other way round.
        "[unicode-bidi:plaintext]",
        "focus-visible:outline-hidden disabled:cursor-(--glowyx-cursor-disabled,not-allowed) forced-colors:disabled:text-[GrayText]",
        fieldClasses.typing,
        fieldClasses.text[size],
        textSizes[size],
      ),
      props,
      ref as ForwardedRef<HTMLElement>,
      {
        rows: minRows,
        value: text,
        disabled: prompt.disabled || ownDisabled,
        enterKeyHint: submitOn === "enter" ? "send" : "enter",
        "aria-label": props["aria-labelledby"] ? undefined : label,
        "aria-describedby": [describedBy, hint && hintId].filter(Boolean).join(" ") || undefined,
        style: {
          "--glowyx-prompt-input-min": minRows,
          "--glowyx-prompt-input-max": Math.max(minRows, maxRows),
          ...style,
        } as CSSProperties,
        onChange: (event: FormEvent<HTMLTextAreaElement>) => type(event.currentTarget.value),
        onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => {
          if (isSubmitKey(event, submitOn)) {
            event.preventDefault();
            held.current = true;
            const { form } = event.currentTarget;
            if (!form?.querySelector(sendIsOff)) form?.requestSubmit();
          } else if (event.key === "Enter" && event.repeat && held.current) {
            // The box is empty by now, and would fill with lines.
            event.preventDefault();
          } else if (
            (event.ctrlKey || event.metaKey) &&
            letterOf(event) === "z" &&
            !event.shiftKey &&
            !event.altKey &&
            !event.defaultPrevented &&
            undoPaste()
          ) {
            event.preventDefault();
          }
        },
        onKeyUp: () => {
          held.current = false;
        },
        onPaste: (event: ClipboardEvent<HTMLTextAreaElement>) => {
          if (!event.defaultPrevented && paste(event.clipboardData)) event.preventDefault();
        },
      },
    );
    return (
      <>
        {box}
        {hint && (
          <span hidden id={hintId}>
            {hint}
          </span>
        )}
      </>
    );
  },
);

export type PromptInputHeaderProps = PartProps<"div">;

/** What stands above the text: attached files, a quote. Empty, it takes no room. */
export const PromptInputHeader = forwardRef<HTMLElement, PromptInputHeaderProps>(
  function PromptInputHeader(props, ref) {
    const { size } = usePrompt("PromptInputHeader");
    return usePart(
      "div",
      "prompt-input-header",
      cn(
        "flex min-w-0 flex-wrap items-center gap-2 empty:hidden",
        size === "sm" ? "px-2 pt-2" : "px-3 pt-3",
      ),
      props,
      ref,
    );
  },
);

export type PromptInputToolbarProps = PartProps<"div">;

/** The row below the text: any controls, and PromptInputSubmit, which goes to its end. */
export const PromptInputToolbar = forwardRef<HTMLElement, PromptInputToolbarProps>(
  function PromptInputToolbar(props, ref) {
    const { size } = usePrompt("PromptInputToolbar");
    return usePart(
      "div",
      "prompt-input-toolbar",
      cn(
        "flex min-w-0 flex-wrap items-center gap-1",
        size === "sm" ? "px-1.5 pb-1.5" : size === "md" ? "px-2 pb-2" : "px-2.5 pb-2.5",
      ),
      props,
      ref,
    );
  },
);

/** 32px, and 40px in the large box. */
const buttonSize = (size: Size) => (size === "lg" ? "md" : "sm");

export interface PromptInputSubmitOwnProps {
  /** Its name while it sends. Default `"Send"`. */
  sendLabel?: string | undefined;
  /** Its name while it stops an answer. Default `"Stop"`. */
  stopLabel?: string | undefined;
}

export type PromptInputSubmitProps = PromptInputSubmitOwnProps &
  Partial<Omit<IconButtonProps, "label" | "type" | "loading">>;

/** Send, and Stop while an answer runs: one button, which keeps the focus when it changes. */
export const PromptInputSubmit = forwardRef<HTMLElement, PromptInputSubmitProps>(
  function PromptInputSubmit(
    {
      sendLabel = "Send",
      stopLabel = "Stop",
      className,
      children,
      disabled,
      onClick,
      onKeyDown,
      onMouseDown,
      ...props
    },
    ref,
  ) {
    const prompt = usePrompt("PromptInputSubmit");
    const { status, size, stop, submitOn, textarea } = prompt;
    const waits = status === "submitted" || status === "streaming";
    return (
      <IconButton
        ref={ref}
        data-slot="prompt-input-submit"
        variant="default"
        size={buttonSize(size)}
        shortcut={stop ? undefined : submitOn === "enter" ? "enter" : "mod+enter"}
        // A button that goes out of use while it has the focus keeps it.
        focusableWhenDisabled={!prompt.disabled}
        {...props}
        label={stop ? stopLabel : sendLabel}
        type={stop ? "button" : "submit"}
        disabled={disabled || prompt.disabled || !(stop || prompt.canSend)}
        className={(state) =>
          cn("ms-auto", typeof className === "function" ? className(state) : className)
        }
        onMouseDown={(event) => {
          onMouseDown?.(event);
          // The focus stays in the text, and with it the keyboard of a phone.
          if (textarea.current?.matches(":focus")) event.preventDefault();
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          // An Enter that is held would send, and then stop what it sent.
          if (event.repeat && event.key === "Enter") event.preventDefault();
        }}
        onClick={(event) => {
          onClick?.(event);
          if (!stop || event.defaultPrevented) return;
          // By the time the click is over this may be Send again, and would send.
          event.preventDefault();
          // The second click of a double click on Send isn't meant to stop.
          if (event.detail < 2) stop();
        }}
      >
        {children ?? (
          <SendStopIcon
            // Nothing has come yet, so something turns. Later the words are the motion.
            state={stop ? "stop" : waits && !prompt.canSend ? "waiting" : "send"}
            showRing={status === "submitted"}
          />
        )}
      </IconButton>
    );
  },
);

export interface PromptInputAttachOwnProps {
  /** Its name. Default `"Attach files"`. */
  label?: string | undefined;
  /**
   * The words of its tooltip, which a screen reader reads as its description: the only place that says
   * what else the box takes. Default `"Attach, drop or paste files"`.
   */
  tooltip?: string | boolean | undefined;
}

export type PromptInputAttachProps = PromptInputAttachOwnProps &
  Partial<Omit<IconButtonProps, keyof PromptInputAttachOwnProps>>;

/** Opens the file dialog. The files go to the `onFiles` of the PromptInput. */
export const PromptInputAttach = forwardRef<HTMLElement, PromptInputAttachProps>(
  function PromptInputAttach(
    {
      label = "Attach files",
      tooltip = "Attach, drop or paste files",
      children,
      disabled,
      onClick,
      ...props
    },
    ref,
  ) {
    const prompt = usePrompt("PromptInputAttach");
    return (
      <IconButton
        ref={ref}
        data-slot="prompt-input-attach"
        size={buttonSize(prompt.size)}
        {...props}
        label={label}
        tooltip={tooltip}
        disabled={disabled || prompt.disabled}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) prompt.openFiles();
        }}
      >
        {children ?? <PaperclipIcon />}
      </IconButton>
    );
  },
);
