"use client";

import { Autocomplete as BaseAutocomplete } from "@base-ui/react/autocomplete";
import { Input as BaseInput } from "@base-ui/react/input";
import { cn } from "cn";
import { XIcon } from "lucide-react";
import {
  type ChangeEvent,
  type FocusEvent,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import {
  cleanEmail,
  domainOf,
  emailDomains,
  isEmail,
  plainDomain,
  suggestEmail,
} from "../../lib/email-field-suggest.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteItem,
  AutocompleteList,
  AutocompleteStatus,
} from "./autocomplete.js";
import type { InputProps } from "./input.js";

/** The words that the field says, for another language. */
export interface EmailFieldLabels {
  /** The error for a text that can't be an address. Default "Enter an address like name@example.com". */
  invalid: string;
  /** The error for a domain that isn't in `allowedDomains`. Default "Use an address at example.com". */
  notAllowed: (domains: readonly string[]) => string;
  /** The error for one in `blockedDomains`. Default "Addresses at example.com can't be used here". */
  blocked: (domain: string) => string;
  /** The name of the button that takes the suggestion. Default "Use ada@example.com". */
  use: (email: string) => string;
  /** The name of the button that refuses it. Default "Keep ada@exmaple.com". */
  keep: (email: string) => string;
  /** What a screen reader hears when domains come up. Default "5 suggestions". */
  completions: (count: number) => string;
}

/** Why the text changed, and the event it came from. */
export interface EmailFieldChangeDetails {
  /**
   * `input` is typing, pasting and autofill, `clean` what was taken away around an address,
   * `suggestion` the button under the field and `completion` a domain from the list.
   */
  reason: "input" | "clean" | "suggestion" | "completion";
  event: Event;
}

export interface EmailFieldOwnProps {
  /** The text in the field, when you keep it yourself. */
  value?: string | undefined;
  /** The text at the start. */
  defaultValue?: string | undefined;
  /** Runs with the text at every change. */
  onValueChange?: ((value: string, details: EmailFieldChangeDetails) => void) | undefined;
  /**
   * The domains that are suggested and completed, the likeliest first. Default: `allowedDomains`, or
   * else twenty large providers.
   */
  domains?: readonly string[] | undefined;
  /** Whether a mistyped domain is noticed after leaving the field. Default `true`. */
  suggest?: boolean | undefined;
  /** Whether domains are listed while somebody types behind the @. Default `false`. */
  complete?: boolean | undefined;
  /** Only addresses at these domains are right: `["example.com"]`. */
  allowedDomains?: readonly string[] | undefined;
  /** Addresses at these domains are wrong. */
  blockedDomains?: readonly string[] | undefined;
  /** The words around the suggestion, which is a button. Default: `(email) => <>Did you mean {email}?</>`. */
  suggestionText?: ((email: ReactNode) => ReactNode) | undefined;
  /** Keeps room for the suggestion, so that nothing below moves when it comes. Default `false`. */
  reserveLine?: boolean | undefined;
  /** The height and the text, as Button's: 32, 40 or 44px high. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** The words, for another language. */
  labels?: Partial<EmailFieldLabels> | undefined;
  /** Styles the box around the input and the suggestion. */
  className?: string | undefined;
}

/** Every prop of Input but `type`. */
export type EmailFieldProps = Omit<InputProps, keyof EmailFieldOwnProps | "type" | "render"> &
  EmailFieldOwnProps;

const orList = (words: readonly string[]) =>
  words.length < 2 ? words.join() : `${words.slice(0, -1).join(", ")} or ${words.at(-1)}`;

const defaultLabels: EmailFieldLabels = {
  invalid: "Enter an address like name@example.com",
  notAllowed: (domains) => `Use an address at ${orList(domains)}`,
  blocked: (domain) => `Addresses at ${domain} can't be used here`,
  use: (email) => `Use ${email}`,
  keep: (email) => `Keep ${email}`,
  completions: (count) =>
    count === 0 ? "" : `${count} ${count === 1 ? "suggestion" : "suggestions"}`,
};

const defaultText = (email: ReactNode) => <>Did you mean {email}?</>;

// Physical sides: text-right. The input reads from the left on every page, but stands at the page's start.

/** The most domains in the list. With more, typing one more letter is faster than reading. */
const MOST = 6;

/** An address. Where it is too long the part before the @ is cut. The domain is what matters: it wraps. */
const Parts = ({
  email,
  className,
  localClassName,
}: {
  email: string;
  className?: string | undefined;
  localClassName?: string | undefined;
}) => (
  <>
    <span data-slot="email-field-local" className={cn("shrink-[999] truncate", localClassName)}>
      {email.slice(0, email.lastIndexOf("@"))}
    </span>
    <span
      data-slot="email-field-domain"
      className={cn("wrap-anywhere max-w-full shrink-0", className)}
    >
      {email.slice(email.lastIndexOf("@"))}
    </span>
  </>
);

/** Changes the text as typing does, so that React, a Field and a form library all hear of it. */
function writeInto(input: HTMLInputElement, text: string) {
  const { prototype } = (input.ownerDocument.defaultView ?? window).HTMLInputElement;
  Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(input, text);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

/**
 * Runs something once no button of the mouse is down. A press on Save takes the focus away first: a
 * line that came at that moment would move Save away from under the mouse, and nothing would be
 * pressed.
 */
function useAfterPress(element: RefObject<HTMLElement>) {
  const isDown = useRef(false);
  const waiting = useRef<(() => void) | null>(null);
  useEffect(() => {
    const page = element.current?.ownerDocument;
    if (!page) return;
    const onDown = () => {
      isDown.current = true;
    };
    const onDone = () => {
      isDown.current = false;
      const run = waiting.current;
      waiting.current = null;
      run?.();
    };
    // A click comes right after this, or never, if the mouse has moved on to something else.
    const onUp = () => {
      setTimeout(onDone, 0);
    };
    page.addEventListener("mousedown", onDown, true);
    page.addEventListener("mouseup", onUp, true);
    return () => {
      waiting.current = null;
      page.removeEventListener("mousedown", onDown, true);
      page.removeEventListener("mouseup", onUp, true);
    };
  }, [element]);
  return (run: (() => void) | null) => {
    if (run && !isDown.current) run();
    else waiting.current = run;
  };
}

/**
 * An input for one e-mail address. After somebody has left it, it asks whether another provider was
 * meant if the domain looks mistyped, and changes nothing by itself. `className` styles the box
 * around it all; `ref` and every other prop go to the input.
 */
export const EmailField = forwardRef<HTMLInputElement, EmailFieldProps>(function EmailField(
  {
    value,
    defaultValue,
    onValueChange,
    domains: domainsProp,
    suggest = true,
    complete = false,
    allowedDomains,
    blockedDomains,
    suggestionText = defaultText,
    reserveLine = false,
    size = "md",
    variant,
    labels,
    className,
    name,
    form,
    required,
    disabled,
    readOnly,
    onChange,
    onFocus,
    onBlur,
    onKeyDown,
    ...props
  },
  forwardedRef,
) {
  const inherited = useContext(FieldVariantContext);
  const words = { ...defaultLabels, ...labels };
  const { key: resets, ref: resetRef } = useFormReset(forwardedRef);
  const input = useRef<HTMLInputElement>(null);
  const ref = useMergedRefs(input, resetRef);
  /** With a list Base UI has a second input, out of sight, and that is the one a Field looks at. */
  const hidden = useRef<HTMLInputElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const reason = useRef<EmailFieldChangeDetails["reason"]>("input");
  const refused = useRef(new Set<string>());
  const [offer, setOffer] = useState<{ text: string; email: string } | null>(null);
  const [typed, setTyped] = useState(defaultValue ?? "");
  const [isListOpen, setIsListOpen] = useState(false);
  const { announce, region } = useAnnounce();
  const afterPress = useAfterPress(input as RefObject<HTMLElement>);

  const allowed = allowedDomains?.map(plainDomain);
  const blocked = blockedDomains?.map(plainDomain);
  const canUse = (domain: string) =>
    !blocked?.includes(domain) && (!allowed || allowed.includes(domain));
  const domains = (domainsProp ?? allowed ?? emailDomains).map(plainDomain).filter(canUse);

  const errorOf = (text: string) => {
    const email = cleanEmail(text);
    if (!email) return "";
    if (!isEmail(email)) return words.invalid;
    const domain = domainOf(email);
    if (canUse(domain)) return "";
    return blocked?.includes(domain) || !allowed
      ? words.blocked(domain)
      : words.notAllowed(allowed);
  };

  // The browser's own check of type="email" refuses accents and takes addresses without a dot.
  const ours = useRef("");
  const check = () => {
    if (!input.current) return;
    const error = errorOf(input.current.value);
    if (error === ours.current) return;
    for (const element of [input.current, hidden.current]) {
      if (!element) continue;
      const isOurs = element.validationMessage === ours.current || !element.willValidate;
      // An error that a Field's `validate` has put there stays.
      if (error || isOurs) element.setCustomValidity(error);
    }
    ours.current = error;
  };

  // The text may also change without an event: through `value`, a reset, or a script.
  useIsomorphicLayoutEffect(() => {
    check();
    if (offer && input.current?.value !== offer.text) setOffer(null);
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: a form that starts again asks again
  useEffect(() => refused.current.clear(), [resets]);

  const offered = offer?.email;
  useEffect(() => {
    // As it is drawn, so that it is in the language of `suggestionText`.
    announce((offered && line.current?.textContent) || "");
  }, [offered, announce]);

  const write = (text: string, why: EmailFieldChangeDetails["reason"]) => {
    if (!input.current) return;
    reason.current = why;
    writeInto(input.current, text);
    reason.current = "input";
  };

  const clean = () => {
    const element = input.current;
    if (!element || element.readOnly || element.disabled) return;
    const text = cleanEmail(element.value);
    if (text !== element.value) write(text, "clean");
  };

  const ask = () => {
    const element = input.current;
    if (!element || !suggest || element.readOnly || element.disabled) return;
    const text = element.value;
    const email = refused.current.has(text) ? null : suggestEmail(text, domains);
    setOffer((last) =>
      last?.text === text && last.email === email ? last : email ? { text, email } : null,
    );
  };

  /** Back into the input, behind the last letter. */
  const goBack = () => {
    const { length } = input.current?.value ?? "";
    input.current?.focus();
    input.current?.setSelectionRange(length, length);
  };

  const change = (text: string, event: Event, why = reason.current) => {
    setTyped(text);
    onValueChange?.(text, { reason: why, event });
  };

  const inputProps = {
    // Not type="email": it refuses addresses with an accent, hides spaces from us and doesn't tell
    // where the caret is. A phone shows the same keyboard for this.
    type: "text",
    inputMode: "email",
    autoComplete: "email",
    autoCapitalize: "none",
    autoCorrect: "off",
    spellCheck: false,
    // An address reads from left to right in every language.
    dir: "ltr",
    ...(props as object),
    ref,
    "data-slot": "email-field-input",
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const { currentTarget, nativeEvent } = event;
      const { inputType } = nativeEvent as InputEvent;
      // Before anybody has read it. While typing it would move the caret.
      if (inputType === "insertFromPaste" || inputType === "insertFromDrop") {
        const text = cleanEmail(currentTarget.value);
        if (text !== currentTarget.value) currentTarget.value = text;
      }
      check();
      if (offer && currentTarget.value !== offer.text) setOffer(null);
      onChange?.(event as Parameters<NonNullable<typeof onChange>>[0]);
    },
    onFocus: (event: FocusEvent<HTMLInputElement>) => {
      afterPress(null);
      onFocus?.(event as Parameters<NonNullable<typeof onFocus>>[0]);
    },
    onBlur: (event: FocusEvent<HTMLInputElement>) => {
      const { currentTarget, relatedTarget } = event;
      const { activeElement } = currentTarget.getRootNode() as Document | ShadowRoot;
      // Another window has come before this one: whoever comes back types on.
      if (relatedTarget !== null || activeElement !== currentTarget) {
        clean();
        afterPress(ask);
      }
      onBlur?.(event as Parameters<NonNullable<typeof onBlur>>[0]);
    },
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
      onKeyDown?.(event as Parameters<NonNullable<typeof onKeyDown>>[0]);
      if (event.defaultPrevented || event.nativeEvent.isComposing) return;
      // Enter sends the form without leaving the field.
      if (event.key === "Enter") clean();
      // Base UI empties the field with Escape once the list is gone. Here that key is the dialog's.
      if (event.key === "Escape" && !isOpen) {
        (event as { preventBaseUIHandler?: () => void }).preventBaseUIHandler?.();
      }
    },
    className: cn(
      "rtl:text-right",
      fieldClasses.box,
      fieldClasses.height[size],
      fieldClasses.padding[size],
      fieldClasses.text[size],
      fieldClasses.typing,
      fieldClasses.states,
      "flex py-1",
      fieldVariants[variant ?? inherited],
    ),
  } as const;

  const text = value ?? typed;
  const at = text.indexOf("@");
  const begun = text.slice(at + 1).toLowerCase();
  const items =
    complete && at > 0
      ? domains
          .filter((domain) => domain.startsWith(begun) && domain !== begun)
          .slice(0, MOST)
          .map((domain) => `${text.slice(0, at)}@${domain}`)
      : [];
  const isOpen = isListOpen && items.length > 0;

  const suggestion = offer && !disabled && !readOnly && (
    <div
      data-slot="email-field-suggestion"
      className="starting:opacity-0 flex items-start gap-1 text-muted-foreground text-sm transition-opacity duration-200 motion-reduce:transition-none"
    >
      <span ref={line} data-slot="email-field-text" className="wrap-anywhere min-w-0 py-0.5">
        {suggestionText(
          <button
            type="button"
            data-slot="email-field-use"
            dir="ltr"
            aria-label={words.use(offer.email)}
            className={cn(
              // Room for the question mark, which would stand alone on a second line.
              "inline-flex max-w-[calc(100%-1em)] cursor-(--glowyx-cursor-action,pointer) rounded-sm align-bottom text-foreground underline decoration-muted-foreground underline-offset-3",
              "transition-[text-decoration-color,box-shadow] duration-150 hover:decoration-foreground motion-reduce:transition-none",
              "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
            )}
            onClick={() => {
              write(offer.email, "suggestion");
              setOffer(null);
              goBack();
            }}
          >
            <Parts email={offer.email} className="font-semibold" />
          </button>,
        )}
      </span>
      <button
        type="button"
        data-slot="email-field-keep"
        aria-label={words.keep(offer.text)}
        className={cn(
          "inline-flex size-6 shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-md text-muted-foreground",
          "transition-[color,background-color,box-shadow] duration-150 hover:bg-muted hover:text-foreground motion-reduce:transition-none",
          "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
        )}
        onClick={() => {
          refused.current.add(offer.text);
          setOffer(null);
          goBack();
        }}
      >
        <XIcon aria-hidden="true" data-slot="email-field-cross" className="size-3.5" />
      </button>
    </div>
  );

  const shared = { name, form, required, disabled, readOnly };
  return (
    <div
      data-slot="email-field"
      data-size={size}
      className={cn("flex w-full min-w-0 flex-col gap-1", className)}
    >
      {complete ? (
        <Autocomplete
          {...shared}
          inputRef={hidden}
          items={items}
          filter={null}
          value={value}
          defaultValue={defaultValue}
          open={isOpen}
          onOpenChange={setIsListOpen}
          onValueChange={(next, details) =>
            change(
              next,
              details.event,
              details.reason === "item-press" ? "completion" : reason.current,
            )
          }
        >
          <BaseAutocomplete.Input {...inputProps} />
          <AutocompleteContent>
            <AutocompleteList>
              {(email: string) => (
                // Named as a whole, or its two parts would be read as two words.
                <AutocompleteItem key={email} value={email} aria-label={email}>
                  <span dir="ltr" data-slot="email-field-item" className="flex min-w-0">
                    <Parts email={email} localClassName="text-muted-foreground" />
                  </span>
                </AutocompleteItem>
              )}
            </AutocompleteList>
          </AutocompleteContent>
          <AutocompleteStatus className="sr-only" label={words.completions} />
        </Autocomplete>
      ) : (
        <BaseInput
          {...shared}
          {...inputProps}
          value={value}
          defaultValue={defaultValue}
          onValueChange={(next, details) => change(next, details.event)}
        />
      )}
      {reserveLine ? (
        <div data-slot="email-field-line" className="min-h-6">
          {suggestion}
        </div>
      ) : (
        suggestion
      )}
      {region}
    </div>
  );
});
