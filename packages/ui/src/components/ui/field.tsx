"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { Fieldset as BaseFieldset } from "@base-ui/react/fieldset";
import { createContext, forwardRef, useContext, useEffect, useState } from "react";
import { useFormReset } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { labelClasses } from "../../lib/label-classes.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

export type FieldProps = BaseField.Root.Props;

// Private: lets FieldError follow its Field's `invalid` prop.
const FieldInvalidContext = createContext(false);

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

/** In development: the inputs that were looked at, and the Fields that have had their warning. */
const seen = new WeakSet<Element>();

/**
 * In development, says once of a Field that it holds a second control with a name or a FieldLabel of
 * its own. Base UI gives all that is in a Field one name, one label and one check: the last control's.
 * Call it in a layout effect, when the controls have registered and are not yet drawn anew.
 */
function warnOfSeveral(field: Element | null): void {
  try {
    if (process.env.NODE_ENV !== "production" && field && !seen.has(field)) {
      const own = <E extends Element>(selector: string) =>
        [...field.querySelectorAll<E>(selector)].filter(
          (element) => element.closest("[data-slot=field]") === field,
        );
      const inputs = own<HTMLInputElement>("input,select,textarea");
      if (inputs.every((input) => seen.has(input))) return;
      for (const input of inputs) seen.add(input);
      const given = inputs.map(({ name }) => name);
      queueMicrotask(() => {
        const lost = inputs.findIndex(({ name }, i) => given[i] && name && name !== given[i]);
        const labels = own<HTMLLabelElement>("[data-slot=field-label]").reverse();
        // The last one names every control, also one in another label or with the same made-up id.
        const last = labels.find(({ id, htmlFor }, i) =>
          labels.some(
            (other, at) =>
              at !== i &&
              ([...other.querySelectorAll("[aria-labelledby]")].some(
                (control) => control.getAttribute("aria-labelledby") === id,
              ) ||
                (htmlFor &&
                  htmlFor === other.htmlFor &&
                  own("[id]").filter((control) => control.id === htmlFor).length > 1)),
          ),
        );
        if (seen.has(field) || (lost < 0 && !last)) return;
        seen.add(field);
        console.warn(
          `Glowyx UI: a Field has one name and one label, for one control. In this one, ${
            lost < 0
              ? `the label "${last?.textContent.trim()}" names another control too`
              : `"${given[lost]}" is sent under the name "${inputs[lost]?.name}"`
          }. Give each control a Field of its own, and put each option of a RadioGroup or CheckboxGroup in a FieldItem.`,
        );
      });
    }
  } catch {
    // Without a bundler there is no `process`, and nobody is developing.
  }
}

// A label that is only text lays it out in a column, where it takes the label's width. So a word
// wider than the page breaks, and in a Field laid out in a row a short one stays whole beside its
// control. `wrap-anywhere` would let the row squeeze "Width" onto two lines.
const labelText =
  "wrap-break-word not-has-[*]:flex-col not-has-[*]:items-stretch not-has-[*]:justify-center";

/**
 * Wires the control inside it to its label, description and error message. It has one name, one label
 * and one check, so give each control a Field of its own. Put it in a `Form`: a plain form never
 * checks a Field's constraints on submit.
 */
export const Field = forwardRef<HTMLDivElement, FieldProps>(function Field(
  { className, invalid, validationMode, ...props },
  forwardedRef,
) {
  // After a submit Base UI checks a control again whenever its value changes. When a group goes back
  // to its default because its form reset, nobody has answered: the Field lets that change pass.
  const { key: resets, ref, element } = useFormReset(forwardedRef);
  const [settled, setSettled] = useState(resets);
  useEffect(() => setSettled(resets), [resets]);
  // At every render: a control may have come.
  useIsomorphicLayoutEffect(() => warnOfSeveral(element.current));
  return (
    <FieldInvalidContext.Provider value={invalid === true}>
      <BaseField.Root
        ref={ref}
        data-slot="field"
        invalid={invalid}
        validationMode={settled === resets ? validationMode : "onBlur"}
        className={mergeClassName(
          [holdHiddenInputs, "flex flex-col gap-(--glowyx-field-gap,--spacing(1.5))"],
          className,
        )}
        {...props}
      />
    </FieldInvalidContext.Provider>
  );
});

export type FieldLabelProps = BaseField.Label.Props;

/** Names the control of its Field, without `htmlFor`. Text with a link in it goes in one `<span>`. */
export const FieldLabel = forwardRef<HTMLLabelElement, FieldLabelProps>(function FieldLabel(
  { className, ...props },
  ref,
) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: Base UI's Field.Label finds its control through the enclosing Field
    <BaseField.Label
      ref={ref}
      data-slot="field-label"
      className={mergeClassName(
        [
          labelClasses,
          labelText,
          "data-disabled:opacity-50",
          // A checkbox or radio stands on the first line of a long label. In :where, so that a class
          // on the control still wins; `:not(br)` weighs just more than styles.css's reset of margins.
          "[:where(&)>:where([data-slot=checkbox],[data-slot=radio-group-item]):not(br)]:mt-[calc((1lh-1rem)/2)] [:where(&)>:where([data-slot=checkbox],[data-slot=radio-group-item])]:self-start",
        ],
        className,
      )}
      {...props}
    />
  );
});

export type FieldDescriptionProps = BaseField.Description.Props;

/**
 * A hint that is read after the control's name. It is a paragraph: for a list or several
 * paragraphs, pass `render={<div />}`.
 */
export const FieldDescription = forwardRef<HTMLParagraphElement, FieldDescriptionProps>(
  function FieldDescription({ className, ...props }, ref) {
    return (
      <BaseField.Description
        ref={ref}
        data-slot="field-description"
        className={mergeClassName(
          "ps-(--glowyx-field-indent,0px) text-muted-foreground text-sm wrap-break-word",
          className,
        )}
        {...props}
      />
    );
  },
);

export type FieldErrorProps = BaseField.Error.Props;

/**
 * The message of a Field that is wrong. Left empty, it shows the browser's message, what `validate`
 * returned or what `Form`'s `errors` say. Without `match`, shows whenever its Field is invalid,
 * whether from the `invalid` prop or a failed constraint. Give `match` a constraint name to show it
 * for that failure only, and never for an error from a server.
 */
export const FieldError = forwardRef<HTMLDivElement, FieldErrorProps>(function FieldError(
  { className, match, children, ...props },
  ref,
) {
  const fieldInvalid = useContext(FieldInvalidContext);
  // A form library's message is undefined while it has none. Handed on, it would hide what Form says.
  const isEmpty = children == null || children === "" || typeof children === "boolean";
  return (
    <BaseField.Error
      ref={ref}
      match={match ?? (fieldInvalid ? true : undefined)}
      data-slot="field-error"
      className={mergeClassName(
        // Forced colours paint over the red, so the weight tells it from the description.
        "ps-(--glowyx-field-indent,0px) text-destructive text-sm wrap-break-word forced-colors:font-semibold",
        className,
      )}
      {...props}
      {...(isEmpty ? {} : { children })}
    />
  );
});

export type FieldItemProps = BaseField.Item.Props;

/**
 * Holds one checkbox, radio or switch with its label, and a description or an error that starts
 * under the label. A checkbox and a radio find the description by themselves. A `Switch` doesn't:
 * give the description an `id` and pass it to the Switch as `aria-describedby`.
 */
export const FieldItem = forwardRef<HTMLDivElement, FieldItemProps>(function FieldItem(
  { className, ...props },
  ref,
) {
  return (
    <BaseField.Item
      ref={ref}
      data-slot="field-item"
      className={mergeClassName(
        [
          "flex flex-col gap-1",
          // Both line up under the label's text: a 16px checkbox or radio, or a 40px switch, and
          // the label's 8px gap. A variable, so a padding of their own still wins.
          "[&>:is([data-slot=field-description],[data-slot=field-error])]:[--glowyx-field-indent:--spacing(6)]",
          "has-[[data-slot=switch]]:[&>:is([data-slot=field-description],[data-slot=field-error])]:[--glowyx-field-indent:--spacing(12)]",
        ],
        className,
      )}
      {...props}
    />
  );
});

export type FieldsetProps = BaseFieldset.Root.Props;

/** Groups the Fields or options that answer one question. Name it with a `FieldsetLegend`. */
export const Fieldset = forwardRef<HTMLFieldSetElement, FieldsetProps>(function Fieldset(
  { className, ...props },
  ref,
) {
  return (
    <BaseFieldset.Root
      ref={ref}
      data-slot="fieldset"
      className={mergeClassName(
        // min-w-0 cancels the browser's min-inline-size: min-content on fieldsets.
        [holdHiddenInputs, "flex min-w-0 flex-col gap-(--glowyx-gap-stack,--spacing(3))"],
        className,
      )}
      {...props}
    />
  );
});

export type FieldsetLegendProps = BaseFieldset.Legend.Props;

/** The title of a `Fieldset`, which screen readers read as the group's name. */
export const FieldsetLegend = forwardRef<HTMLDivElement, FieldsetLegendProps>(
  function FieldsetLegend({ className, ...props }, ref) {
    return (
      <BaseFieldset.Legend
        ref={ref}
        data-slot="fieldset-legend"
        className={mergeClassName([labelClasses, labelText, "font-semibold"], className)}
        {...props}
      />
    );
  },
);
