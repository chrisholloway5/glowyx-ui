"use client";

import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef, useEffect, useRef } from "react";
import { SPAM_TRAP_NAME, spamTrapTimeName } from "../../lib/read-spam-trap.js";

export interface SpamTrapOwnProps {
  /**
   * The name of the field that only robots fill in. Give `readSpamTrap` the same one. Take none that
   * a browser knows how to fill in, such as "company" or "url". Default `"more_details_2"`.
   */
  name?: string | undefined;
  /** What the field says to somebody who does come across it. Default `"Leave this field empty"`. */
  label?: string | undefined;
}

export type SpamTrapProps = SpamTrapOwnProps & Omit<ComponentPropsWithoutRef<"span">, "children">;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

let warned = false;

/** Says once that nothing is sent outside a form: the server would take every robot for a person. */
function warnOfNoForm() {
  try {
    if (warned || process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  warned = true;
  console.warn(
    "SpamTrap: it isn't in a form, so it does nothing. Put it inside the form it guards.",
  );
}

/** Not only keys and presses: dictation and a password manager bring an input alone, a screen reader a click. */
const touches = ["pointerdown", "keydown", "input", "click"] as const;

/** What people type into. The value of a box to tick, a slider or a colour says nothing. */
const typedInto =
  "textarea, input:not([type=checkbox], [type=radio], [type=range], [type=color], [type=hidden])";

/** Whether the form holds something that wasn't in the page: typed before the script ran, or restored by the browser. */
const isTouched = (form: HTMLFormElement) =>
  [...form.querySelectorAll<HTMLInputElement>(typedInto)].some(
    ({ value, defaultValue }) => value !== defaultValue,
  );

/** Writes into `field` how long people were at its form, whenever the form is sent. */
function timeForm(field: HTMLInputElement): (() => void) | undefined {
  const { form } = field;
  if (!form) {
    warnOfNoForm();
    return;
  }
  // By the visitor's clock from end to end, and one that nobody can set. The server's would have to
  // agree with it to the second. 0 is when the page began to load.
  let start = isTouched(form) ? 0 : undefined;
  const elapsed = () =>
    start === undefined ? "" : String(Math.max(0, Math.round(performance.now() - start)));

  const onTouch = () => {
    start ??= performance.now();
  };
  // For a page that reads the fields one by one.
  const onSubmit = () => {
    field.value = elapsed();
  };
  // For every FormData, also one that is made without the form being submitted.
  const onFormData = ({ formData }: FormDataEvent) => {
    if (formData.has(field.name)) formData.set(field.name, elapsed());
  };
  // Nothing on "reset": React resets a form after its action, and whoever then mends one letter of a
  // refused address is quick, and still a person.

  // On their way down, so that a page that stops an event on its way up doesn't hide it.
  for (const type of touches) form.addEventListener(type, onTouch, true);
  form.addEventListener("submit", onSubmit, true);
  form.addEventListener("formdata", onFormData);
  return () => {
    for (const type of touches) form.removeEventListener(type, onTouch, true);
    form.removeEventListener("submit", onSubmit, true);
    form.removeEventListener("formdata", onFormData);
  };
}

/**
 * Keeps simple robots out of a form without a puzzle for people: a field that nobody sees, and the
 * time that passed since the form was first touched. Put it once inside a form, as its first child,
 * and have the server judge what arrives with `readSpamTrap`.
 */
export const SpamTrap = forwardRef<HTMLSpanElement, SpamTrapProps>(function SpamTrap(
  { name = SPAM_TRAP_NAME, label = "Leave this field empty", className, ...props },
  ref,
) {
  const timeRef = useRef<HTMLInputElement>(null);
  useEffect(() => (timeRef.current ? timeForm(timeRef.current) : undefined), []);

  return (
    <span
      ref={ref}
      data-slot="spam-trap"
      aria-hidden="true"
      className={cn(
        // Clipped and not display: none, which robots look for. Fixed takes it out of the form's gaps,
        // and at the window's corner it never makes a box scroll.
        "pointer-events-none fixed start-0 top-0 size-px select-none overflow-hidden whitespace-nowrap [clip-path:inset(50%)]",
        className,
      )}
      {...props}
    >
      <label>
        {label}
        <input
          type="text"
          name={name}
          tabIndex={-1}
          autoComplete="off"
          // What keeps password managers out, which don't heed autoComplete.
          data-1p-ignore=""
          data-bwignore=""
          data-form-type="other"
          data-lpignore="true"
        />
      </label>
      {/* No value here: React would write it back over ours when a prop changes. */}
      <input ref={timeRef} type="hidden" name={spamTrapTimeName(name)} autoComplete="off" />
    </span>
  );
});
