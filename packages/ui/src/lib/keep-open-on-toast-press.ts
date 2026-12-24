/**
 * Wraps `onOpenChange` so a popup stays open when the press that would close it landed on a toast.
 * Base UI counts a toast, which sits outside the popup, as an outside press. A press on a toast's
 * words also moves focus to the toast, and focus that leaves closes a popup that isn't modal.
 */
export function keepOpenOnToastPress<
  Details extends { reason: string; event: Event; cancel(): void },
>(
  onOpenChange?: (open: boolean, details: Details) => void,
): (open: boolean, details: Details) => void {
  return (open, details) => {
    const { event, reason } = details;
    let target: EventTarget | null = null;
    if (reason === "outside-press") target = event.target;
    if (reason === "focus-out") target = (event as FocusEvent).relatedTarget;
    if (!open && target instanceof Element && target.closest('[data-slot="toast-viewport"]')) {
      details.cancel();
      return;
    }
    onOpenChange?.(open, details);
  };
}
