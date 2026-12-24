"use client";

import { EmailField } from "glowyx-ui";
import { useEffect, useRef } from "react";
import type { CombinationOf } from "../content/item.ts";
import type emailField from "../content/items/email-field.ts";

export default function EmailFieldVariant({
  size,
  variant,
  help,
  state,
}: CombinationOf<typeof emailField>) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // As if somebody had left the field, without taking the focus of the page.
    if (state === "suggesting") {
      input.current?.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    }
  }, [state]);
  return (
    <EmailField
      ref={input}
      aria-label="Email"
      size={size}
      variant={variant}
      suggest={help !== "none"}
      complete={help === "completion"}
      defaultValue={state === "default" ? "ada@example.com" : "ada@gmial.com"}
      aria-invalid={state === "invalid" || undefined}
      disabled={state === "disabled"}
      className="w-60"
    />
  );
}
