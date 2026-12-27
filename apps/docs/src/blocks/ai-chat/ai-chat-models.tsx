"use client";

import { ModelPicker, type ModelPickerProps } from "glowyx-ui";

/** The choice between ways of answering, with its list and its search. It comes right after the page. */
export function Models(props: ModelPickerProps) {
  return <ModelPicker {...props} />;
}
