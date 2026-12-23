"use client";

import { Form as BaseForm } from "@base-ui/react/form";
import {
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useCallback,
  useEffect,
  useRef,
} from "react";
import { mergeClassName } from "../../lib/merge-class-name.js";

// biome-ignore lint/suspicious/noExplicitAny: Base UI's own default, so values read like theirs
export type FormProps<FormValues extends Record<string, any> = Record<string, any>> =
  BaseForm.Props<FormValues>;

/** The focused element of the document or shadow root that `node` is in. */
const focusedBeside = (node: Element) =>
  (node.getRootNode() as Document | ShadowRoot).activeElement ?? null;

/**
 * A form that checks its Fields on submit. While one of them is wrong, it sends nothing, shows each
 * FieldError and moves the focus to the first wrong control. Pass a server's messages as `errors`,
 * by the `name` of their Field, and only when its reply comes.
 */
export const Form = forwardRef<HTMLFormElement, FormProps>(function Form(
  { className, children, errors, onSubmitCapture, ...props },
  ref,
) {
  // Moving the focus is what makes a screen reader read an error. After Enter in the first wrong
  // control the focus is there already and nothing would be said, so the live region says it.
  const spokenRef = useRef<HTMLSpanElement>(null);
  const submittedFrom = useRef<Element | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const speakIfFocusStayed = useCallback(() => {
    clearTimeout(timer.current);
    // Late enough for the errors to be on the page and the focus to have moved.
    timer.current = setTimeout(() => {
      const spoken = spokenRef.current;
      const control = submittedFrom.current;
      if (
        !spoken ||
        !control ||
        control !== focusedBeside(spoken) ||
        control.getAttribute("aria-invalid") !== "true"
      ) {
        return;
      }
      submittedFrom.current = null;
      const messages = control
        .closest("[data-slot=field]")
        ?.querySelectorAll("[data-slot=field-error]");
      spoken.textContent = Array.from(messages ?? [], (message) => message.textContent).join(" ");
      // Nobody should come across an old message later.
      timer.current = setTimeout(() => {
        spoken.textContent = "";
      }, 5000);
    }, 100);
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: new errors are a server's reply
  useEffect(() => {
    if (submittedFrom.current) speakIfFocusStayed();
  }, [errors, speakIfFocusStayed]);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <BaseForm
      ref={ref}
      data-slot="form"
      className={mergeClassName("relative flex flex-col gap-6", className)}
      errors={errors}
      onSubmitCapture={(event) => {
        onSubmitCapture?.(event);
        submittedFrom.current = focusedBeside(event.currentTarget);
        if (spokenRef.current) spokenRef.current.textContent = "";
        speakIfFocusStayed();
      }}
      {...props}
    >
      {children}
      <span ref={spokenRef} data-slot="form-live-error" aria-live="polite" className="sr-only" />
    </BaseForm>
  );
  // biome-ignore lint/suspicious/noExplicitAny: the same as FormProps
}) as <FormValues extends Record<string, any> = Record<string, any>>(
  props: FormProps<FormValues> & RefAttributes<HTMLFormElement>,
) => ReactElement;
