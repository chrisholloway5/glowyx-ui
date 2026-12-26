"use client";

import { Form as BaseForm } from "@base-ui/react/form";
import {
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { FormNamesContext } from "../../hooks/form-names-context.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

// Base UI's own default for the values: an object that holds anything.
export type FormProps<FormValues extends BaseForm.Values = BaseForm.Values> =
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
  { className, children, errors, onSubmitCapture, onResetCapture, onFocusCapture, ...props },
  ref,
) {
  // Moving the focus is what makes a screen reader read an error. After Enter in the first wrong
  // control the focus is there already and nothing would be said, so the live region says it.
  const spokenRef = useRef<HTMLSpanElement>(null);
  const submittedFrom = useRef<Element | null>(null);
  /** Where the focus came from, if it has moved since the submit or the server's reply. */
  const cameFrom = useRef<Element | null | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const lookAfterFocus = useCallback(() => {
    clearTimeout(timer.current);
    // Late enough for the errors to be on the page and the focus to have moved.
    timer.current = setTimeout(() => {
      const spoken = spokenRef.current;
      const control = submittedFrom.current;
      if (!spoken) return;
      const focused = focusedBeside(spoken);
      // A choice of an AddOnGroup isn't wrong itself: its group is, which has the name and the error.
      const wrong = focused?.closest("[aria-invalid=true],[data-invalid]");
      if (!focused || !wrong) return;
      // Safari's engine leaves the window where it is when the focus moves while a form is being sent.
      if (spoken.parentElement?.contains(wrong)) {
        const whole =
          wrong.closest("[data-slot=field]") ??
          wrong.closest("fieldset,[role=radiogroup]") ??
          wrong;
        // Of more choices than there is room for, the edge that is nearest would be the wrong one.
        const isHigh = whole.clientHeight > window.innerHeight / 2;
        (isHigh ? focused : whole).scrollIntoView?.({ block: isHigh ? "center" : "nearest" });
      }
      if (focused.getAttribute("aria-invalid") !== "true") return;
      const field = focused.closest("[data-slot=field]");
      // From one box of a code to the first: they belong to a group, which has the description and is
      // read only to whoever comes into it.
      const isInside = !focused.hasAttribute("aria-describedby") && field?.contains(control);
      if (!control || !(control === focused || isInside)) return;
      submittedFrom.current = null;
      // Somebody went elsewhere while the server was slow: the way back into the field has read it.
      const from = cameFrom.current;
      if (from !== undefined && !field?.contains(from)) return;
      const messages = field?.querySelectorAll("[data-slot=field-error]");
      spoken.textContent = Array.from(messages ?? [], (message) => message.textContent).join(" ");
      // Nobody should come across an old message later.
      timer.current = setTimeout(() => {
        spoken.textContent = "";
      }, 5000);
    }, 100);
  }, []);

  // Before Base UI moves the focus to what the reply is about, which it does in an effect.
  useIsomorphicLayoutEffect(() => {
    cameFrom.current = undefined;
  }, [errors]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: new errors are a server's reply
  useEffect(() => {
    if (submittedFrom.current) lookAfterFocus();
  }, [errors, lookAfterFocus]);
  useEffect(() => () => clearTimeout(timer.current), []);

  // React 19 resets a form after its action, also when the reply holds errors. A Radio Group or
  // Checkbox Group goes back to its default then, which Base UI takes for an answer and drops the
  // error that has just come. So errors that come with a reset are handed over twice, the second
  // time as a copy in the render that changes the groups.
  const [given, setGiven] = useState({ of: errors, errors });
  if (given.of !== errors) setGiven({ of: errors, errors });
  const [names] = useState(() => new Set<() => void>());
  const settledErrors = useRef(errors);
  useEffect(() => {
    settledErrors.current = errors;
  }, [errors]);

  return (
    <BaseForm
      ref={ref}
      data-slot="form"
      className={mergeClassName(
        "relative flex flex-col gap-(--glowyx-form-gap,var(--glowyx-gap-group,--spacing(6)))",
        className,
      )}
      errors={given.errors}
      onResetCapture={(event) => {
        onResetCapture?.(event);
        const before = settledErrors.current;
        queueMicrotask(() =>
          setGiven((last) =>
            last.of === before ? last : { of: last.of, errors: last.of && { ...last.of } },
          ),
        );
      }}
      onFocusCapture={(event) => {
        onFocusCapture?.(event);
        cameFrom.current = event.relatedTarget;
      }}
      onSubmitCapture={(event) => {
        onSubmitCapture?.(event);
        // While no field is wrong, what is left of the errors was for fields that have gone. It must
        // not meet one that takes over a name. At once, or Base UI would take it for the reply.
        if (!event.currentTarget.querySelector("[data-invalid]")) {
          if (Object.keys(given.errors ?? {}).length > 0) {
            flushSync(() => setGiven({ of: errors, errors: undefined }));
          }
          for (const rename of names) rename();
        }
        submittedFrom.current = focusedBeside(event.currentTarget);
        cameFrom.current = undefined;
        if (spokenRef.current) spokenRef.current.textContent = "";
        lookAfterFocus();
      }}
      {...props}
    >
      {/* First, because space-y-* and divide-y give every child but the last a margin or a line. */}
      <span ref={spokenRef} data-slot="form-live-error" aria-live="polite" className="sr-only" />
      <FormNamesContext.Provider value={names}>{children}</FormNamesContext.Provider>
    </BaseForm>
  );
}) as <FormValues extends BaseForm.Values = BaseForm.Values>(
  props: FormProps<FormValues> & RefAttributes<HTMLFormElement>,
) => ReactElement;
