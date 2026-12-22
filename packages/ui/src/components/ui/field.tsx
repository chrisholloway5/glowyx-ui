"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { Fieldset as BaseFieldset } from "@base-ui/react/fieldset";
import { cn } from "cn";
import { forwardRef } from "react";
import { labelClasses } from "./label.js";

export type FieldProps = BaseField.Root.Props;

/** Wires the control inside it to its label, description and error message. */
export const Field = forwardRef<HTMLDivElement, FieldProps>(function Field(
  { className, ...props },
  ref,
) {
  return (
    <BaseField.Root
      ref={ref}
      data-slot="field"
      className={(state) =>
        cn("flex flex-col gap-1.5", typeof className === "function" ? className(state) : className)
      }
      {...props}
    />
  );
});

export type FieldLabelProps = BaseField.Label.Props;

export const FieldLabel = forwardRef<HTMLLabelElement, FieldLabelProps>(function FieldLabel(
  { className, ...props },
  ref,
) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: Base UI's Field.Label finds its control through the enclosing Field
    <BaseField.Label
      ref={ref}
      data-slot="field-label"
      className={(state) =>
        cn(
          labelClasses,
          "data-disabled:opacity-50",
          typeof className === "function" ? className(state) : className,
        )
      }
      {...props}
    />
  );
});

export type FieldDescriptionProps = BaseField.Description.Props;

export const FieldDescription = forwardRef<HTMLParagraphElement, FieldDescriptionProps>(
  function FieldDescription({ className, ...props }, ref) {
    return (
      <BaseField.Description
        ref={ref}
        data-slot="field-description"
        className={(state) =>
          cn(
            "text-muted-foreground text-sm",
            typeof className === "function" ? className(state) : className,
          )
        }
        {...props}
      />
    );
  },
);

export type FieldErrorProps = BaseField.Error.Props;

/** Shows when the field is invalid. Give `match` a constraint name to show for that one only. */
export const FieldError = forwardRef<HTMLDivElement, FieldErrorProps>(function FieldError(
  { className, ...props },
  ref,
) {
  return (
    <BaseField.Error
      ref={ref}
      data-slot="field-error"
      className={(state) =>
        cn(
          "text-destructive text-sm",
          typeof className === "function" ? className(state) : className,
        )
      }
      {...props}
    />
  );
});

export type FieldItemProps = BaseField.Item.Props;

/** Holds one checkbox or radio option and its optional description. */
export const FieldItem = forwardRef<HTMLDivElement, FieldItemProps>(function FieldItem(
  { className, ...props },
  ref,
) {
  return (
    <BaseField.Item
      ref={ref}
      data-slot="field-item"
      className={(state) =>
        cn(
          "flex flex-col gap-1",
          // 16px control + 8px gap: the description lines up under the label's text.
          "[&>[data-slot=field-description]]:pl-6",
          typeof className === "function" ? className(state) : className,
        )
      }
      {...props}
    />
  );
});

export type FieldsetProps = BaseFieldset.Root.Props;

export const Fieldset = forwardRef<HTMLFieldSetElement, FieldsetProps>(function Fieldset(
  { className, ...props },
  ref,
) {
  return (
    <BaseFieldset.Root
      ref={ref}
      data-slot="fieldset"
      className={(state) =>
        cn(
          // min-w-0 cancels the browser's min-inline-size: min-content on fieldsets.
          "flex min-w-0 flex-col gap-3",
          typeof className === "function" ? className(state) : className,
        )
      }
      {...props}
    />
  );
});

export type FieldsetLegendProps = BaseFieldset.Legend.Props;

export const FieldsetLegend = forwardRef<HTMLDivElement, FieldsetLegendProps>(
  function FieldsetLegend({ className, ...props }, ref) {
    return (
      <BaseFieldset.Legend
        ref={ref}
        data-slot="fieldset-legend"
        className={(state) =>
          cn(labelClasses, typeof className === "function" ? className(state) : className)
        }
        {...props}
      />
    );
  },
);
