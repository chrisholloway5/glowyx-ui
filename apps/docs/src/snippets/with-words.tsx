"use client";

import type { DialogContentProps, LoadMoreProps, NumberFieldProps } from "glowyx-ui";
import {
  DialogContent as BaseDialogContent,
  LoadMore as BaseLoadMore,
  NumberField as BaseNumberField,
} from "glowyx-ui";
import { useWords } from "./words-provider";

export function DialogContent(props: DialogContentProps) {
  return <BaseDialogContent {...useWords().dialog} {...props} />;
}

export function LoadMore(props: LoadMoreProps) {
  return <BaseLoadMore {...useWords().loadMore} {...props} />;
}

export function NumberField(props: NumberFieldProps) {
  const { locale, numberField } = useWords();
  return <BaseNumberField locale={locale} {...numberField} {...props} />;
}
