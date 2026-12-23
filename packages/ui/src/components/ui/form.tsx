"use client";

import { Form as BaseForm } from "@base-ui/react/form";
import { forwardRef, type ReactElement, type RefAttributes } from "react";
import { mergeClassName } from "../../lib/merge-class-name.js";

// biome-ignore lint/suspicious/noExplicitAny: Base UI's own default, so values read like theirs
export type FormProps<FormValues extends Record<string, any> = Record<string, any>> =
  BaseForm.Props<FormValues>;

/**
 * A form that checks its Fields on submit. While one of them is wrong, it sends nothing, shows each
 * FieldError and moves the focus to the first wrong control. Pass a server's messages as `errors`,
 * by the `name` of their Field.
 */
export const Form = forwardRef<HTMLFormElement, FormProps>(function Form(
  { className, ...props },
  ref,
) {
  return (
    <BaseForm
      ref={ref}
      data-slot="form"
      className={mergeClassName("flex flex-col gap-4", className)}
      {...props}
    />
  );
  // biome-ignore lint/suspicious/noExplicitAny: the same as FormProps
}) as <FormValues extends Record<string, any> = Record<string, any>>(
  props: FormProps<FormValues> & RefAttributes<HTMLFormElement>,
) => ReactElement;
