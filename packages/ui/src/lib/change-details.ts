/**
 * The second argument of `onValueChange` for a change that a part of ours makes and no part of Base
 * UI: with a reason, the event and `cancel`, just as Base UI's own.
 * Kept free of "use client" so any module can import it.
 */
export function changeDetails<Details extends { reason: string; event: Event }>(
  reason: Details["reason"],
  event: Event,
  /** What this control's details have besides, such as the index of a thumb. */
  extra: object = {},
): Details {
  let canceled = false;
  let allowed = false;
  const details = {
    reason,
    event,
    trigger: undefined,
    cancel() {
      canceled = true;
    },
    allowPropagation() {
      allowed = true;
    },
    get isCanceled() {
      return canceled;
    },
    get isPropagationAllowed() {
      return allowed;
    },
  };
  return Object.assign(details, extra) as unknown as Details;
}
