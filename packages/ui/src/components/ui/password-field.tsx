"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { ArrowBigUpDashIcon } from "lucide-react";
import { forwardRef, useEffect, useId, useReducer, useRef, useState } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import type { FieldSize } from "../../lib/field-styles.js";
import type { FieldVariant } from "../../lib/field-variants.js";
import { statusClasses } from "../../lib/status-styles.js";
import { EyeToggleIcon } from "../icons/slash-toggle-icons.js";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  type InputGroupInputProps,
} from "./input-group.js";

/** The words that the field says. */
export interface PasswordFieldLabels {
  /** The button's name while the password is hidden. Default "Show password". */
  show: string;
  /** The button's name while it is shown. Default "Hide password". */
  hide: string;
  /** Said when it has been shown. Default "Password is shown". */
  shown: string;
  /** Said when it has been hidden. Default "Password is hidden". */
  hidden: string;
  /** Said once when Caps Lock is on, and the tooltip of its mark. Default "Caps Lock is on". */
  capsLock: string;
}

/** Why the password was shown or hidden, and the event it came from. */
export interface PasswordFieldRevealedDetails {
  reason: "press" | "submit" | "reset";
  event: Event;
}

export interface PasswordFieldOwnProps {
  /** The height and the text, as Button's: 32, 40 or 44px high. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** Whether the password can be read, when you keep that yourself. */
  revealed?: boolean | undefined;
  /** Whether it can be read at the start. Default `false`. */
  defaultRevealed?: boolean | undefined;
  /**
   * Runs when the button is pressed, and with `false` when the form is submitted or reset while the
   * password is shown.
   */
  onRevealedChange?:
    | ((revealed: boolean, details: PasswordFieldRevealedDetails) => void)
    | undefined;
  /** Whether a mark shows that Caps Lock is on. Default `true`. */
  showCapsLock?: boolean | undefined;
  /** What Safari's password generator has to respect, such as `"minlength: 12; required: digit;"`. */
  passwordRules?: string | undefined;
  /** The words of the button and of what screen readers hear, for another language. */
  labels?: Partial<PasswordFieldLabels> | undefined;
  /** Styles the frame around the input and the button. */
  className?: string | undefined;
}

/** Every prop of Input but `type`. */
export type PasswordFieldProps = Omit<InputGroupInputProps, "type" | "className"> &
  PasswordFieldOwnProps;

const defaultLabels: PasswordFieldLabels = {
  show: "Show password",
  hide: "Hide password",
  shown: "Password is shown",
  hidden: "Password is hidden",
  capsLock: "Caps Lock is on",
};

/**
 * A password input with a button that shows what was typed. `className` styles the frame; `ref` and
 * every other prop go to the input. For a new password, set `autoComplete="new-password"`.
 */
export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  function PasswordField(
    {
      size,
      variant,
      revealed: revealedProp,
      defaultRevealed = false,
      onRevealedChange,
      showCapsLock = true,
      passwordRules,
      labels,
      className,
      id: idProp,
      disabled,
      readOnly,
      ...props
    },
    forwardedRef,
  ) {
    const words = { ...defaultLabels, ...labels };
    const [ownRevealed, setOwnRevealed] = useState(defaultRevealed);
    const revealed = revealedProp ?? ownRevealed;
    const [capsLock, setCapsLock] = useState(false);
    const [, drawAgain] = useReducer((count: number) => count + 1, 0);
    const ownId = useId();
    const id = idProp ?? ownId;
    const input = useRef<HTMLInputElement>(null);
    const ref = useMergedRefs(input, forwardedRef);
    /** Where the caret was when the button was pressed. */
    const caret = useRef<Parameters<HTMLInputElement["setSelectionRange"]> | null>(null);
    const { announce, region } = useAnnounce();

    const change = useStableCallback((next: boolean, details: PasswordFieldRevealedDetails) => {
      setOwnRevealed(next);
      onRevealedChange?.(next, details);
    });

    // A password that is sent from a text input ends up among the browser's suggestions for other text
    // fields. So the element itself is changed, before any listener runs and the browser reads it.
    const hide = useStableCallback((event: Event) => {
      const element = input.current;
      if (!element?.form || event.target !== element.form || element.type === "password") return;
      element.type = "password";
      change(false, { reason: event.type === "reset" ? "reset" : "submit", event });
      // An owner who keeps it shown gets it back, when the form has been read.
      setTimeout(drawAgain, 0);
    });
    useEffect(() => {
      const root = input.current?.getRootNode();
      root?.addEventListener("submit", hide, true);
      root?.addEventListener("reset", hide, true);
      return () => {
        root?.removeEventListener("submit", hide, true);
        root?.removeEventListener("reset", hide, true);
      };
    }, [hide]);

    const type = revealed ? "text" : "password";
    useIsomorphicLayoutEffect(() => {
      const element = input.current;
      if (element && element.type !== type) element.type = type;
    });

    // The browser may lose the caret when the type changes.
    useIsomorphicLayoutEffect(() => {
      if (!caret.current) return;
      input.current?.setSelectionRange(...caret.current);
      caret.current = null;
      announce(revealed ? words.shown : words.hidden);
    }, [revealed]);

    const readCapsLock = (event: { getModifierState: (key: "CapsLock") => boolean }) => {
      const on = showCapsLock && !readOnly && event.getModifierState("CapsLock");
      if (on === capsLock) return;
      setCapsLock(on);
      // Once, and not at each key.
      announce(on ? words.capsLock : "");
    };

    return (
      <InputGroup
        data-slot="password-field"
        size={size}
        variant={variant}
        disabled={disabled}
        readOnly={readOnly}
        className={className}
      >
        <InputGroupInput
          autoComplete="current-password"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          {...(passwordRules !== undefined && { passwordrules: passwordRules })}
          {...mergeProps<"input">(
            {
              onKeyDown: readCapsLock,
              // Some systems tell only here that it has been turned off.
              onKeyUp: readCapsLock,
              onClick: readCapsLock,
              onBlur: () => setCapsLock(false),
            },
            props as object,
          )}
          ref={ref}
          id={id}
          type={type}
          className={cn(
            // Letters and digits that look alike differ in it: l, I and 1, O and 0.
            revealed && "font-mono",
            // Edge draws a button of its own.
            "[&::-ms-clear]:hidden [&::-ms-reveal]:hidden",
          )}
        />
        <InputGroupAddon align="end">
          {capsLock && (
            <span
              data-slot="password-field-caps-lock"
              aria-hidden="true"
              title={words.capsLock}
              className={cn(
                "flex size-5 shrink-0 items-center justify-center rounded-full [print-color-adjust:exact] forced-colors:border [&>svg]:size-3.5",
                statusClasses.warning,
              )}
            >
              <ArrowBigUpDashIcon />
            </span>
          )}
          <InputGroupButton
            data-slot="password-field-toggle"
            iconOnly
            // Reading a password that can't be changed is what it is there for.
            keepEnabled
            aria-label={revealed ? words.hide : words.show}
            aria-controls={id}
            onMouseDown={(event) => {
              // A mouse or a finger leaves the focus in the input, and a phone's keyboard open.
              const root = event.currentTarget.getRootNode() as Document | ShadowRoot;
              if (root.activeElement === input.current) event.preventDefault();
            }}
            onClick={(event) => {
              const { selectionStart, selectionEnd, selectionDirection } =
                input.current as HTMLInputElement;
              caret.current = [selectionStart, selectionEnd, selectionDirection ?? undefined];
              change(!revealed, { reason: "press", event: event.nativeEvent });
            }}
          >
            <EyeToggleIcon on={revealed} />
          </InputGroupButton>
          {region}
        </InputGroupAddon>
      </InputGroup>
    );
  },
);
