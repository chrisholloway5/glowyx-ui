"use client";

import { cn } from "cn";
import {
  type FocusEvent,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import type { SubmitOn } from "../../lib/submit-key.js";
import { Button } from "./button.js";
import { PromptInput, type PromptInputProps, PromptInputTextarea } from "./prompt-input.js";

export interface MessageEditorOwnProps {
  /** The text, when your app holds it. */
  value?: string | undefined;
  /** The text of the message as it was sent. */
  defaultValue?: string | undefined;
  /** Called with the text at every change. */
  onValueChange?: ((value: string) => void) | undefined;
  /**
   * Called with the new text, without blank lines around it. Return a promise and the editor waits for
   * it: when it rejects, the text stays and the editor says so. Taking the editor away is your part.
   */
  onSave: (text: string) => unknown;
  /** Called by Cancel and by Escape. Taking the editor away is your part. */
  onCancel?: (() => void) | undefined;
  /** Called with what `onSave` threw. */
  onSaveError?: ((error: unknown) => void) | undefined;
  /**
   * Whether something beside the text has changed, such as a file that was removed: Send then works
   * with the text as it was. Default `false`.
   */
  changed?: boolean | undefined;
  /** Allows an empty text, as for a message with files. Default `false`. */
  allowEmpty?: boolean | undefined;
  /** Shows that it is being saved, when your app knows and `onSave` returns no promise. Default `false`. */
  loading?: boolean | undefined;
  /** What went wrong, when your app knows. It stands in place of the hint. */
  error?: ReactNode | undefined;
  /** What sending does, such as "The answers below will be replaced". It is read out with the text. */
  hint?: ReactNode | undefined;
  /** Which press sends: Enter alone, or only Ctrl+Enter and Cmd+Enter. Default `"enter"`. */
  submitOn?: SubmitOn | undefined;
  /** What Enter does, for screen readers. Default: as in PromptInputTextarea. */
  submitHint?: string | null | undefined;
  /** `"bubble"` has the fill of the user's bubble, `"card"` a card's with a line around it. Default `"bubble"`. */
  variant?: "bubble" | "card" | undefined;
  /** The size of the text, as in Message. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** How many lines it grows to before it scrolls. Default `12`. */
  maxRows?: number | undefined;
  /** Whether it takes the focus when it opens, with the caret at the end. Default `true`. */
  autoFocus?: boolean | undefined;
  /**
   * Where the focus goes when the editor leaves the page. Default: what had it before, else the
   * message that the editor stood in.
   */
  finalFocus?: RefObject<HTMLElement | null> | (() => HTMLElement | null | undefined) | undefined;
  /** The name of the editor. Default `"Edit message"`. */
  label?: string | undefined;
  /** Default `"Send"`. */
  saveLabel?: string | undefined;
  /** Default `"Cancel"`. */
  cancelLabel?: string | undefined;
  /** What the first Escape says when there are changes. Default `"Press Escape again to discard your changes."` */
  discardLabel?: string | undefined;
  /** What it says when `onSave` fails, or a function that says it from the error. Default `"Not sent. Your text is still here."` */
  errorLabel?: string | ((error: unknown) => string) | undefined;
}

export type MessageEditorProps = MessageEditorOwnProps &
  Omit<
    PromptInputProps,
    | keyof MessageEditorOwnProps
    | "status"
    | "onStop"
    | "canQueue"
    | "onSubmit"
    | "draftKey"
    | "disabled"
  >;

const frame = {
  bubble: [
    "rounded-(--glowyx-message-editor-radius,--theme(--radius-lg)) border-transparent bg-secondary text-secondary-foreground forced-colors:border-[CanvasText]",
    // A ghost button's hover is `muted`, which would be lost on the bubble's fill.
    "[--muted:color-mix(in_oklab,var(--secondary)_90%,var(--foreground))]",
  ].join(" "),
  card: "rounded-(--glowyx-message-editor-radius,--theme(--radius-lg))",
};

/** The same text as in MessageContent, and 16px where iOS would zoom in. */
const textClasses = {
  sm: "px-3 sm:[--field-text:0.875rem] pointer-coarse:[--field-text:1rem]",
  md: "px-4 [--glowyx-prompt-input-pad:0.625rem] sm:[--field-text:0.9375rem] pointer-coarse:[--field-text:1rem]",
};

/** As PromptInput sends it: indents of the first line stay, blank lines around the text don't. */
const tidy = (text: string) => text.replace(/^(?:[^\S\n]*\n)+/, "").trimEnd();

/**
 * Edits a message that was sent, in its place. Show it instead of MessageContent, in the same Message.
 * It opens with the caret at the end, and gives the focus back when it goes.
 */
export const MessageEditor = forwardRef<HTMLFormElement, MessageEditorProps>(function MessageEditor(
  {
    value,
    defaultValue = "",
    onValueChange,
    onSave,
    onCancel,
    onSaveError,
    changed = false,
    allowEmpty = false,
    loading = false,
    error: ownError,
    hint,
    submitOn = "enter",
    submitHint,
    variant = "bubble",
    size = "md",
    maxRows = 12,
    autoFocus = true,
    finalFocus,
    label = "Edit message",
    saveLabel = "Send",
    cancelLabel = "Cancel",
    discardLabel = "Press Escape again to discard your changes.",
    errorLabel = "Not sent. Your text is still here.",
    className,
    children,
    onKeyDown,
    onBlur,
    ...props
  },
  forwardedRef,
) {
  const [text, setText] = useControllableState<string>({ value, defaultValue, onValueChange });
  /** What was sent last: the text to compare with. */
  const [sent, setSent] = useState(text);
  /** Whether the first Escape has been pressed. */
  const [asking, setAsking] = useState(false);
  const form = useRef<HTMLFormElement | null>(null);
  const ref = useMergedRefs<HTMLFormElement>(form, forwardedRef);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const noteId = useId();
  const { announce, region } = useAnnounce({ delay: 0 });

  const save = useAsyncAction<unknown, [string]>((_, next) => onSave(next), {
    onSuccess: (_, next) => setSent(next),
    onError: onSaveError,
  });
  const pending = loading || save.pending;
  const hasOwnError = ownError != null && ownError !== false;
  // What the app says went wrong was never sent, whatever `onSave` made of it.
  const isChanged = changed || hasOwnError || tidy(text) !== tidy(sent);
  const canSave = !pending && isChanged && (allowEmpty || text.trim() !== "");

  useFocusReturn(form, textarea, autoFocus, finalFocus);

  const failed = hasOwnError ? ownError : save.error !== null;
  const reason =
    failed === true
      ? typeof errorLabel === "function"
        ? errorLabel(save.error)
        : errorLabel
      : failed;
  const isError = Boolean(reason) && !pending && !asking;
  const note = asking ? discardLabel : isError ? reason : hint;

  const handleKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    onKeyDown?.(event);
    if (event.key !== "Escape" || event.defaultPrevented) return;
    // It takes back a word that is still being composed.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    // The dialog around the chat stays open.
    event.stopPropagation();
    if (pending || event.repeat) return;
    if (isChanged && !asking) {
      setAsking(true);
      announce(discardLabel);
      return;
    }
    onCancel?.();
  };

  return (
    <PromptInput
      ref={ref}
      {...props}
      data-slot="message-editor"
      data-variant={variant}
      data-size={size}
      data-status={isError ? "error" : pending ? "saving" : "idle"}
      variant="outline"
      size={size}
      label={label}
      value={text}
      // What a reset of the form brings back.
      defaultValue={sent}
      onValueChange={(next) => {
        setAsking(false);
        setText(next);
      }}
      submitOn={submitOn}
      allowEmpty
      onSubmit={() => {
        if (!canSave) return;
        setAsking(false);
        void save.run(tidy(text));
      }}
      onKeyDown={handleKeyDown}
      onBlur={(event: FocusEvent<HTMLFormElement>) => {
        onBlur?.(event);
        // A question from a while ago isn't answered by the next Escape.
        if (!event.currentTarget.contains(event.relatedTarget)) setAsking(false);
      }}
      className={cn(frame[variant], className)}
    >
      <PromptInputTextarea
        ref={textarea}
        data-slot="message-editor-textarea"
        label={label}
        maxRows={maxRows}
        submitHint={submitHint}
        readOnly={pending}
        aria-describedby={note ? noteId : undefined}
        className={textClasses[size]}
      />
      {children != null && children !== false && (
        <div
          data-slot="message-editor-extra"
          className={cn(
            "flex min-w-0 flex-wrap items-center gap-2 pb-2 empty:hidden",
            size === "sm" ? "px-2" : "px-3",
          )}
        >
          {children}
        </div>
      )}
      <div
        data-slot="message-editor-footer"
        className={cn(
          "flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2",
          size === "sm" ? "ps-3 pe-1.5 pb-1.5" : "ps-4 pe-2 pb-2",
        )}
      >
        {note && (
          <p
            // Screen readers may miss a role that comes to an element they know.
            key={isError ? "error" : "note"}
            id={noteId}
            data-slot="message-editor-note"
            role={isError ? "alert" : undefined}
            className={cn(
              "wrap-break-word min-w-0 flex-1 basis-40 text-[0.8125rem] leading-5",
              isError
                ? // The red alone has 4.4:1 on the bubble in dark mode.
                  "text-[color-mix(in_oklab,--theme(--color-destructive)_82%,--theme(--color-foreground))]"
                : asking
                  ? "font-medium text-foreground"
                  : "text-muted-foreground",
            )}
          >
            {note}
          </p>
        )}
        <span
          data-slot="message-editor-actions"
          className="ms-auto flex max-w-full flex-wrap justify-end gap-1.5"
        >
          <Button
            data-slot="message-editor-cancel"
            variant="ghost"
            size="sm"
            disabled={pending}
            focusableWhenDisabled
            onClick={() => onCancel?.()}
          >
            {cancelLabel}
          </Button>
          <Button
            data-slot="message-editor-save"
            type="submit"
            size="sm"
            loading={pending}
            disabled={!canSave}
            focusableWhenDisabled
          >
            {saveLabel}
          </Button>
        </span>
      </div>
      {region}
    </PromptInput>
  );
});

/** Takes the focus when it opens, and gives it back when it goes with the focus in it. */
function useFocusReturn(
  form: { current: HTMLFormElement | null },
  textarea: { current: HTMLTextAreaElement | null },
  autoFocus: boolean,
  finalFocus: MessageEditorOwnProps["finalFocus"],
) {
  const opener = useRef<Element | null>(null);
  const goal = useRef(finalFocus);
  useEffect(() => {
    goal.current = finalFocus;
  }, [finalFocus]);

  useIsomorphicLayoutEffect(() => {
    const root = form.current;
    const box = textarea.current;
    if (!root || !box) return;
    const { activeElement, body } = root.ownerDocument;
    if (activeElement !== body && !root.contains(activeElement)) opener.current = activeElement;
    if (autoFocus) {
      box.focus({ preventScroll: true });
      box.setSelectionRange(box.value.length, box.value.length);
      // Only when some of it is out of view.
      root.scrollIntoView?.({ block: "nearest" });
    }
    const message = root.closest<HTMLElement>("[data-slot=message]");
    return () => {
      if (!root.contains(root.ownerDocument.activeElement)) return;
      // The button may come back in the same render.
      queueMicrotask(() => {
        const { activeElement: now, body: page } = root.ownerDocument;
        if (root.isConnected || (now && now !== page)) return;
        const wanted = typeof goal.current === "function" ? goal.current() : goal.current?.current;
        const last = opener.current as HTMLElement | null;
        const target = wanted ?? (last?.isConnected ? last : message);
        if (!target?.isConnected) return;
        target.focus({ preventScroll: true });
        if (target.ownerDocument.activeElement === target) return;
        // A message takes no focus by itself. With it, Tab goes on from here and not from the top.
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
        target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
      });
    };
  }, []);
}
