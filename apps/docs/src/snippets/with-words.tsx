"use client";

import type { DialogContentProps, NumberFieldProps, PagerProps } from "glowyx-ui";
import {
  DialogContent as BaseDialogContent,
  NumberField as BaseNumberField,
  Pager as BasePager,
} from "glowyx-ui";
import { useWords } from "./words-provider";

export function DialogContent(props: DialogContentProps) {
  return <BaseDialogContent {...useWords().dialog} {...props} />;
}

export function NumberField(props: NumberFieldProps) {
  const { locale, numberField } = useWords();
  return <BaseNumberField locale={locale} {...numberField} {...props} />;
}

export function Pager(props: PagerProps) {
  const { locale, pager } = useWords();
  return <BasePager locale={locale} {...pager} {...props} />;
}
