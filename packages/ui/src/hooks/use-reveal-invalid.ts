"use client";

import { useEffect, useRef } from "react";
import { flushSync } from "react-dom";

/** The form of a control, or of a part that stands for one and has its hidden input right after it. */
function formOf(element: Element): HTMLFormElement | null {
  const input = [element, element.nextElementSibling].find((el) => el && "form" in el);
  return (input as HTMLInputElement | undefined)?.form ?? element.closest("form");
}

/** Opens a closed panel as the browser's find in page does, which Base UI answers in its own state. */
function reveal(panel: Element) {
  // At once: the browser moves the focus as soon as the `invalid` events are over.
  flushSync(() => void panel.dispatchEvent(new Event("beforematch")));
  // Safari finds a field focusable again only once it has laid out what was hidden.
  panel.getBoundingClientRect();
}

/**
 * Opens a closed Accordion or Collapsible panel when its form is sent and the form's first invalid
 * field is inside. The browser can't focus a field in a hidden panel, so sending would do nothing
 * and say nothing. Put the ref on an element inside the panel, around its content.
 */
export function useRevealInvalid<E extends HTMLElement>() {
  const body = useRef<E>(null);

  useEffect(() => {
    // These events don't leave a shadow root.
    const root = (body.current?.getRootNode() ?? document) as Document | ShadowRoot;
    const closedPanelAround = (field: Element) => {
      if (!body.current?.contains(field)) return null;
      const panel = body.current.closest("[data-open], [data-closed]");
      return panel?.hasAttribute("hidden") ? panel : null;
    };

    // The browser's own validation: each invalid field gets an event, and the first one the focus.
    const onInvalid = (event: Event) => {
      const field = event.target as HTMLInputElement;
      const panel = closedPanelAround(field);
      if (!panel) return;
      const first = Array.from(field.form?.elements ?? [field]).find((control) =>
        control.matches(":invalid:not(fieldset)"),
      );
      // Only for the first: opening a second section can close the one that has just opened.
      if (field === first) reveal(panel);
    };

    // A form that validates itself, as Base UI's does, marks its fields once it has been sent, or
    // once the server has answered. That counts until the person moves on.
    let sent: HTMLFormElement | null = null;
    const showMarked = () => {
      const field = Array.from(root.querySelectorAll<HTMLElement>('[aria-invalid="true"]')).find(
        (marked) => formOf(marked) === sent,
      );
      const panel = field && closedPanelAround(field);
      if (!panel) return;
      reveal(panel);
      field.focus();
      // A group is marked as one, and the control to focus is in it.
      if (!field.contains(root.activeElement)) {
        const inner =
          field.querySelector<HTMLElement>('[tabindex="0"]') ?? field.querySelector("input");
        inner?.focus();
      }
    };
    const marks = new MutationObserver(showMarked);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const moveOn = () => {
      sent = null;
      clearTimeout(timer);
      marks.disconnect();
    };
    const onSubmit = (event: Event) => {
      moveOn();
      if (!body.current) return;
      sent = event.target as HTMLFormElement;
      marks.observe(body.current, { subtree: true, attributeFilter: ["aria-invalid"] });
      // A field that was marked before and still is doesn't change.
      timer = setTimeout(showMarked);
    };

    root.addEventListener("invalid", onInvalid, true);
    root.addEventListener("submit", onSubmit, true);
    root.addEventListener("focusin", moveOn);
    root.addEventListener("pointerdown", moveOn, true);
    return () => {
      moveOn();
      root.removeEventListener("invalid", onInvalid, true);
      root.removeEventListener("submit", onSubmit, true);
      root.removeEventListener("focusin", moveOn);
      root.removeEventListener("pointerdown", moveOn, true);
    };
  }, []);

  return body;
}
