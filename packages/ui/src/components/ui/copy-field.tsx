"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { XIcon } from "lucide-react";
import {
  type ClipboardEvent,
  forwardRef,
  type MouseEvent,
  type ReactNode,
  type Ref,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useCopy } from "../../hooks/use-copy.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useTimeout } from "../../hooks/use-timeout.js";
import type { FieldSize } from "../../lib/field-styles.js";
import type { FieldVariant } from "../../lib/field-variants.js";
import { isApple } from "../../lib/hotkey.js";
import { InputGroupContext } from "../../lib/input-group-context.js";
import { CopyCheckIcon } from "../icons/copy-check-icon.js";
import { EyeToggleIcon } from "../icons/slash-toggle-icons.js";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  type InputGroupInputProps,
  InputGroupText,
  InputGroupTextarea,
  type InputGroupTextareaProps,
} from "./input-group.js";

/** The words that the field writes and says. `label` is the field's own `label`. */
export interface CopyFieldLabels {
  /** The copy button's name. Default "Copy", or "Copy API key". */
  copy: (label: string | undefined) => string;
  /** Said once the text is on the clipboard. Default "Copied". */
  copied: string;
  /**
   * Shown when the browser refused, with the text selected. `keys` are those that copy, or `null` on a
   * device without a keyboard. Default "Press Ctrl+C to copy".
   */
  refused: (keys: string | null) => string;
  /** The name of the button that shows a secret. Default "Show", or "Show API key". */
  show: (label: string | undefined) => string;
  /** Its name while the secret shows. Default "Hide", or "Hide API key". */
  hide: (label: string | undefined) => string;
  /** What screen readers read with a hidden secret. Default "Hidden, ends in 4f2a". */
  hidden: (end: string) => string;
  /** Shown when `loadSecret` failed. Default "Could not be loaded. Try again." */
  loadFailed: string;
}

/** Why a secret was shown or hidden. `event` is there when a person or the browser caused it. */
export interface CopyFieldRevealedDetails {
  reason: "press" | "copy-refused" | "load-failed" | "timeout" | "page-hidden";
  event?: Event | undefined;
}

export interface CopyFieldOwnProps {
  /** The text to take away. With `loadSecret` it is the short form that shows, such as `"sk_…4f2a"`. */
  value: string;
  /** What it is, such as `"API key"`: the name of the text and of its buttons. Not needed in a Field with a FieldLabel. */
  label?: string | undefined;
  /** Shows only the ends of the text, and a button that shows all of it. Default `false`. */
  secret?: boolean | undefined;
  /** How many characters of a hidden secret show. A short one shows none. Default `{ start: 3, end: 4 }`. */
  ends?: { start: number; end: number } | undefined;
  /** Fetches a secret when it is shown or copied, so that the page never holds it before. */
  loadSecret?: (() => Promise<string>) | undefined;
  /** Whether the secret shows, when you keep that yourself. */
  revealed?: boolean | undefined;
  /** Whether it shows at the start. Default `false`. */
  defaultRevealed?: boolean | undefined;
  /** Runs when the secret is shown or hidden. */
  onRevealedChange?: ((revealed: boolean, details: CopyFieldRevealedDetails) => void) | undefined;
  /** How long a secret shows, in milliseconds. `Infinity` keeps it there. Default `30000`. */
  hideAfter?: number | undefined;
  /** Breaks a long text over several lines. A secret stays on one. Default `false`. */
  wrap?: boolean | undefined;
  /** More buttons at the end, such as an InputGroupButton that makes a new key. */
  actions?: ReactNode | undefined;
  /** The height and the text, as Button's: 32, 40 or 44px high. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** Takes the text and the buttons out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** Runs with the whole text once a press on the button has put it on the clipboard. */
  onCopied?: ((text: string) => void) | undefined;
  /** Runs with what `loadSecret` threw. */
  onLoadError?: ((error: unknown) => void) | undefined;
  /** The words, for another language. */
  labels?: Partial<CopyFieldLabels> | undefined;
  /** Styles the frame around the text and the buttons. */
  className?: string | undefined;
}

export type CopyFieldProps = Omit<
  InputGroupInputProps,
  | keyof CopyFieldOwnProps
  | "defaultValue"
  | "onValueChange"
  | "onChange"
  | "type"
  | "name"
  | "required"
  | "readOnly"
  | "render"
  | "children"
> &
  CopyFieldOwnProps;

const defaultLabels: CopyFieldLabels = {
  copy: (label) => (label ? `Copy ${label}` : "Copy"),
  copied: "Copied",
  refused: (keys) => (keys ? `Press ${keys} to copy` : "Hold the text to copy it"),
  show: (label) => (label ? `Show ${label}` : "Show"),
  hide: (label) => (label ? `Hide ${label}` : "Hide"),
  hidden: (end) => (end ? `Hidden, ends in ${end}` : "Hidden"),
  loadFailed: "Could not be loaded. Try again.",
};

/** The ends of a secret. One that is short would be half given away by them. */
function endsOf(secret: string, { start, end }: { start: number; end: number }) {
  if (secret.length < (start + end) * 2) return { short: "•".repeat(8), last: "" };
  const last = end > 0 ? secret.slice(-end) : "";
  return { short: `${secret.slice(0, start)}…${last}`, last };
}

/** A read-only input takes its buttons out of use. Here they are what the field is for. */
function Usable({ children }: { children: ReactNode }) {
  const group = useContext(InputGroupContext);
  const value = useMemo(() => ({ ...group, now: { ...group.now, readOnly: false } }), [group]);
  return <InputGroupContext.Provider value={value}>{children}</InputGroupContext.Provider>;
}

/**
 * Shows a link, a key or a command that people take away. It isn't a form control and submits
 * nothing. `className` styles the frame; `ref` and every other prop go to the text.
 */
export const CopyField = forwardRef<HTMLInputElement | HTMLTextAreaElement, CopyFieldProps>(
  function CopyField(
    {
      value,
      label,
      loadSecret,
      secret = loadSecret !== undefined,
      ends = { start: 3, end: 4 },
      revealed: revealedProp,
      defaultRevealed = false,
      onRevealedChange,
      hideAfter = 30_000,
      wrap = false,
      actions,
      size,
      variant,
      disabled = false,
      onCopied,
      onLoadError,
      labels,
      className,
      ...props
    },
    forwardedRef,
  ) {
    const words = { ...defaultLabels, ...labels };
    const element = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
    const ref = useMergedRefs(element, forwardedRef);
    const [ownRevealed, setOwnRevealed] = useState(defaultRevealed);
    const revealed = secret && (revealedProp ?? ownRevealed);
    /** What `loadSecret` gave, for as long as it shows. */
    const [loaded, setLoaded] = useState<string | null>(null);
    const [problem, setProblem] = useState<string | null>(null);
    const { copy, status, reset } = useCopy();
    const { announce, region } = useAnnounce({ delay: 100 });

    const isLoading = revealed && loadSecret !== undefined && loaded === null;
    const isHidden = secret && (!revealed || isLoading);
    const cut = endsOf(value, ends);
    const shown = isHidden ? (loadSecret ? value : cut.short) : (loaded ?? value);
    const last = loadSecret ? (value.split(/[.…•*]/).at(-1) ?? "") : cut.last;

    // Another text: whatever was said about the last one isn't true of this one.
    const [seen, setSeen] = useState(value);
    if (seen !== value) {
      setSeen(value);
      setLoaded(null);
      setProblem(null);
    }
    const latest = useRef(value);
    useEffect(() => {
      if (latest.current === value) return;
      latest.current = value;
      reset();
    }, [value, reset]);

    const change = useStableCallback((next: boolean, details: CopyFieldRevealedDetails) => {
      setOwnRevealed(next);
      if (!next) setLoaded(null);
      onRevealedChange?.(next, details);
    });
    const tell = (message: string) => {
      setProblem(message);
      announce(message);
    };

    const load = useStableCallback(() => loadSecret?.());
    const loadFailed = useStableCallback((error: unknown) => {
      change(false, { reason: "load-failed" });
      tell(words.loadFailed);
      onLoadError?.(error);
    });
    // biome-ignore lint/correctness/useExhaustiveDependencies: another value has another secret
    useEffect(() => {
      if (!isLoading) return;
      let gone = false;
      // In a promise from the start, so that a function that throws at once ends here too.
      Promise.resolve()
        .then(load)
        .then(
          (text) => gone || setLoaded(text ?? ""),
          (error) => gone || loadFailed(error),
        );
      return () => {
        gone = true;
      };
    }, [isLoading, value, load, loadFailed]);

    const isOpen = secret && !isHidden;
    useTimeout(() => change(false, { reason: "timeout" }), isOpen ? hideAfter : null);
    useEffect(() => {
      const page = element.current?.ownerDocument;
      if (!isOpen || !page) return;
      const onVisibility = (event: Event) => {
        if (page.visibilityState === "hidden") change(false, { reason: "page-hidden", event });
      };
      page.addEventListener("visibilitychange", onVisibility);
      return () => page.removeEventListener("visibilitychange", onVisibility);
    }, [isOpen, change]);

    /** Set when the text has to be copied by hand. It is marked once all of it is there. */
    const mark = useRef(false);
    useIsomorphicLayoutEffect(() => {
      if (!mark.current || isHidden) return;
      mark.current = false;
      element.current?.focus();
      element.current?.select();
    });

    const copyAll = useStableCallback(async (near: Element, event: Event) => {
      setProblem(null);
      let text = loaded ?? value;
      let thrown: { error: unknown } | undefined;
      const fetchText = async () => {
        try {
          text = (await loadSecret?.()) ?? "";
          return text;
        } catch (error) {
          thrown = { error };
          throw error;
        }
      };
      // The function goes to the clipboard as it is: after an await, Safari refuses.
      const fetched = loadSecret !== undefined && loaded === null;
      const done = await copy(fetched ? fetchText : text, { near });
      // Another text has come while this one was fetched: a secret must not show under its name.
      if (latest.current !== value) return;
      if (done) {
        announce(words.copied);
        onCopied?.(text);
      } else if (thrown) {
        tell(words.loadFailed);
        onLoadError?.(thrown.error);
      } else {
        mark.current = true;
        if (fetched) setLoaded(text);
        if (secret && !revealed) change(true, { reason: "copy-refused", event });
        const hasKeys = !matchMedia("(pointer: coarse)").matches;
        tell(words.refused(hasKeys ? (isApple() ? "⌘C" : "Ctrl+C") : null));
      }
    });

    const text = {
      autoComplete: "off",
      spellCheck: false,
      ...(label !== undefined && { "aria-label": label }),
      ...mergeProps<"input">(
        {
          // One press marks all of it. Whoever drags or presses twice wants a part.
          onClick: ({ currentTarget }) => {
            if (currentTarget.selectionStart === currentTarget.selectionEnd) currentTarget.select();
          },
          onCopy: (event: ClipboardEvent<HTMLInputElement>) => {
            if (!isHidden) {
              setProblem(null);
              return;
            }
            // Nobody wants the short form of a secret on the clipboard.
            event.preventDefault();
            if (loadSecret) void copyAll(event.currentTarget, event.nativeEvent);
            else {
              event.clipboardData.setData("text/plain", value);
              announce(words.copied);
            }
          },
        },
        props as object,
      ),
      value: shown,
      // A link or a key runs from left to right in every language, and begins where the page does.
      dir: "ltr",
    };
    const textClasses = "font-mono rtl:text-end";
    const copied = status === "copied";
    const failed = status === "failed";

    return (
      <InputGroup
        data-slot="copy-field"
        data-revealed={isOpen ? "" : undefined}
        data-copied={copied ? "" : undefined}
        data-failed={failed ? "" : undefined}
        size={size}
        variant={variant}
        disabled={disabled}
        className={className}
      >
        {wrap && !secret ? (
          <InputGroupTextarea
            {...(text as InputGroupTextareaProps)}
            ref={ref as Ref<HTMLTextAreaElement>}
            data-slot="copy-field-text"
            readOnly
            autoGrow
            // Where a browser can't fit the height to the text, a guess, and the rest scrolls.
            rows={Math.min(6, Math.ceil(value.length / 36) || 1)}
            className={`${textClasses} min-h-0 resize-none break-all`}
          />
        ) : (
          <InputGroupInput
            {...(text as InputGroupInputProps)}
            ref={ref as Ref<HTMLInputElement>}
            data-slot="copy-field-text"
            readOnly
            className={textClasses}
          />
        )}
        {isHidden && (
          <InputGroupText data-slot="copy-field-hidden" className="sr-only">
            {words.hidden(last)}
          </InputGroupText>
        )}
        <InputGroupAddon align="end" className="gap-0.5">
          <Usable>
            {secret && (
              <InputGroupButton
                data-slot="copy-field-toggle"
                iconOnly
                loading={isLoading}
                aria-label={revealed ? words.hide(label) : words.show(label)}
                onClick={({ nativeEvent }: MouseEvent) => {
                  setProblem(null);
                  change(!revealed, { reason: "press", event: nativeEvent });
                }}
              >
                <EyeToggleIcon on={revealed} />
              </InputGroupButton>
            )}
            <InputGroupButton
              data-slot="copy-field-copy"
              iconOnly
              loading={status === "copying"}
              aria-label={words.copy(label)}
              onClick={(event: MouseEvent) => copyAll(event.currentTarget, event.nativeEvent)}
            >
              {failed ? (
                <XIcon
                  aria-hidden="true"
                  data-slot="copy-field-icon"
                  className="text-destructive forced-colors:text-inherit"
                />
              ) : (
                <CopyCheckIcon
                  on={copied}
                  className={copied ? "text-success forced-colors:text-inherit" : ""}
                />
              )}
            </InputGroupButton>
            {actions}
          </Usable>
          {region}
        </InputGroupAddon>
        {problem !== null && (
          <InputGroupAddon
            align="bottom"
            divided
            data-slot="copy-field-problem"
            // Said by the region, and shown until the text is copied.
            className="min-h-0 py-1.5 text-foreground text-xs"
          >
            {problem}
          </InputGroupAddon>
        )}
      </InputGroup>
    );
  },
);
