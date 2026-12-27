"use client";

import { type RefObject, useEffect, useState } from "react";

const passwordInput =
  "input:not([type=hidden],[type=checkbox],[type=radio],[type=button],[aria-hidden=true])";

const read = (field: Element | null) =>
  field?.querySelector<HTMLInputElement>(passwordInput)?.value ?? "";

/**
 * The password that belongs to the element of `ref`: `value`, or without it what stands in the input
 * of the Field around it. So nobody has to keep a password in a state of their own, from where React
 * would write it into the page's markup.
 */
export function usePasswordStrengthInput(
  ref: RefObject<Element | null>,
  value: string | undefined,
): { password: string; field: Element | null } {
  const [field, setField] = useState<Element | null>(null);
  const [typed, setTyped] = useState("");
  const isGiven = value !== undefined;

  // After every render: the input may be another one by now.
  // eslint-disable-next-line -- what it depends on is chosen on purpose
  useEffect(() => {
    const found = ref.current?.closest("[data-slot=field]") ?? null;
    setField(found);
    setTyped(isGiven ? "" : read(found));
  });

  useEffect(() => {
    if (!field || isGiven) return;
    const take = () => setTyped(read(field));
    let timer: ReturnType<typeof setTimeout> | undefined;
    // The browser empties the input only after the event has been through the page.
    const afterReset = () => {
      timer = setTimeout(take, 0);
    };
    const root = field.getRootNode();
    field.addEventListener("input", take);
    field.addEventListener("change", take);
    root.addEventListener("reset", afterReset, true);
    // No event tells of a password that its owner sets. React writes that into the attribute.
    const observer = new MutationObserver(take);
    observer.observe(field, { attributeFilter: ["value"], subtree: true });
    return () => {
      clearTimeout(timer);
      field.removeEventListener("input", take);
      field.removeEventListener("change", take);
      root.removeEventListener("reset", afterReset, true);
      observer.disconnect();
    };
  }, [field, isGiven]);

  return { password: value ?? typed, field };
}
