"use client";

import { useEffect, useRef } from "react";
import { flushSync } from "react-dom";

/** The form of a control, or of a part that stands for one and has its hidden input right after it. */
function formOf(element: Element): HTMLFormElement | null {
  const input = [element, element.nextElementSibling].find((el) => el && "form" in el);
  return (input as HTMLInputElement | undefined)?.form ?? element.closest("form");
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** Scrolls back to a focused field that moved away when the section above it closed. */
async function keepInView(panel: Element, root: Document | ShadowRoot) {
  const accordion = panel.closest("[data-slot=accordion]");
  const closing = "[data-slot=accordion-content][data-closed]:not([hidden])";
  // A panel is hidden once it has closed.
  do await nextFrame();
  while (panel.isConnected && accordion?.querySelector(closing));
  const field = root.activeElement;
  if (!field || !panel.contains(field)) return;
  const top = () => field.getBoundingClientRect().top;
  const before = top();
  // This does nothing for a field that is in view, also inside a box that scrolls.
  field.scrollIntoView?.({ block: "nearest", behavior: "instant" });
  if (top() !== before) field.scrollIntoView({ block: "center", behavior: "instant" });
}

/** Opens a closed panel as the browser's find in page does, which Base UI answers in its own state. */
function reveal(panel: Element, root: Document | ShadowRoot) {
  // At once: the browser moves the focus as soon as the `invalid` events are over.
  flushSync(() => void panel.dispatchEvent(new Event("beforematch")));
  // Safari finds a field focusable again only once it has laid out what was hidden.
  panel.getBoundingClientRect();
  void keepInView(panel, root);
}

/** Whether opening `panel` would close the section that `active` is in. */
function wouldClose(panel: Element, active: Element | null) {
  if (!panel.matches("[data-slot=accordion-content]")) return false;
  const accordion = panel.closest("[data-slot=accordion]");
  const section = active?.closest("[data-slot=accordion-content]");
  return Boolean(section && accordion?.contains(section)) && !accordion?.matches("[data-multiple]");
}

/**
 * Opens a closed Accordion or Collapsible panel when its form is sent and the form's first invalid
 * field is inside. The browser can't focus a field in a hidden panel, so sending would do nothing
 * and say nothing. A script's `requestSubmit()` and `reportValidity()` open it too; its
 * `checkValidity()`, which only asks, doesn't. Put the ref on an element inside the panel, around
 * its content.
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

    // The form whose submit button is being pressed. Enter in a field presses it as well.
    let pressed: HTMLFormElement | null = null;
    const onClick = (event: Event) => {
      // The target of a script's click can be the document, which has no `closest`.
      const target = event.target as Partial<Element>;
      const button = target.closest?.<HTMLButtonElement>("button, input");
      if (!button?.form || !["submit", "image"].includes(button.type)) return;
      pressed = button.form;
      // The browser checks the form before this runs.
      setTimeout(() => {
        pressed = null;
      });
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
      if (field !== first) return;
      if (pressed && pressed === field.form) {
        reveal(panel, root);
        return;
      }
      // A script asked. `checkValidity()` sends the same events as `reportValidity()`, but only the
      // second goes on to focus the field. So let it, and see before anything is drawn.
      const hidden = panel.getAttribute("hidden") ?? "";
      panel.removeAttribute("hidden");
      panel.getBoundingClientRect();
      queueMicrotask(() => {
        if (panel.contains(root.activeElement)) reveal(panel, root);
        else if (panel.hasAttribute("data-closed")) panel.setAttribute("hidden", hidden);
      });
    };

    // A form that validates itself, as Base UI's does, marks its fields once it has been sent, or
    // once the server has answered.
    let sent: HTMLFormElement | null = null;
    // Once the person has gone on to something else, the focus is theirs.
    let away = false;
    const showMarked = () => {
      const field = Array.from(root.querySelectorAll<HTMLElement>('[aria-invalid="true"]')).find(
        (marked) => formOf(marked) === sent,
      );
      const panel = field && closedPanelAround(field);
      // Not under their hands. While they are in a section this would close, it stays closed, also
      // once they have left: it opens when the form marks a field in it again, or is sent again.
      if (!panel || (away && wouldClose(panel, root.activeElement))) return;
      const takeFocus = !away;
      stopWaiting();
      reveal(panel, root);
      if (!takeFocus) return;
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
    const stopWaiting = () => {
      sent = null;
      clearTimeout(timer);
      marks.disconnect();
    };
    const onSubmit = (event: Event) => {
      stopWaiting();
      if (!body.current) return;
      sent = event.target as HTMLFormElement;
      away = false;
      marks.observe(body.current, { subtree: true, attributeFilter: ["aria-invalid"] });
      // A field that was marked before and still is doesn't change.
      timer = setTimeout(showMarked);
    };
    const onMovedOn = () => {
      away = true;
    };

    const movedOn = ["focusin", "pointerdown", "input"];
    root.addEventListener("click", onClick, true);
    root.addEventListener("invalid", onInvalid, true);
    root.addEventListener("submit", onSubmit, true);
    for (const type of movedOn) root.addEventListener(type, onMovedOn, true);
    return () => {
      stopWaiting();
      root.removeEventListener("click", onClick, true);
      root.removeEventListener("invalid", onInvalid, true);
      root.removeEventListener("submit", onSubmit, true);
      for (const type of movedOn) root.removeEventListener(type, onMovedOn, true);
    };
  }, []);

  return body;
}
