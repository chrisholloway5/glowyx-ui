/**
 * How a Number Scrub finds the number that it changes. A label stands beside its field and not in it,
 * so there is no context between the two: the field puts itself here under its input, which the label
 * knows from the browser.
 */
import type { NumberField as BaseNumberField } from "@base-ui/react/number-field";

export interface NumberScrubTarget {
  /** The number now, or `null` for none. */
  value: number | null;
  /** Where a change begins while there is no number. Default: 0. */
  from?: number | null | undefined;
  min?: number | undefined;
  max?: number | undefined;
  step?: number | "any" | undefined;
  smallStep?: number | undefined;
  largeStep?: number | undefined;
  /** Takes a number, as long as the drag goes on. */
  change: (value: number | null, event: Event) => void;
  /** Runs once at the end. */
  commit: (value: number | null, event: Event) => void;
}

/** By the input of the field. What is in the box is the field's last render. */
export const numberScrubTargets = new WeakMap<Element, { readonly current: NumberScrubTarget }>();

/** What Base UI hands on with a change, for one that comes from us. */
export function scrubDetails(event: Event): BaseNumberField.Root.ChangeEventDetails {
  let isCanceled = false;
  let isPropagationAllowed = false;
  const details = {
    reason: "scrub",
    event,
    trigger: undefined,
    cancel: () => {
      isCanceled = true;
    },
    allowPropagation: () => {
      isPropagationAllowed = true;
    },
    get isCanceled() {
      return isCanceled;
    },
    get isPropagationAllowed() {
      return isPropagationAllowed;
    },
  };
  return details as unknown as BaseNumberField.Root.ChangeEventDetails;
}

const placesOf = (value: number) => {
  const [digits = "", exponent = "0"] = String(value).toLowerCase().split("e");
  return Math.max(0, (digits.split(".")[1]?.length ?? 0) - Number(exponent));
};

/** So many steps on from a number: within the limits, and without the 0.30000000000000004 of a float. */
export function stepped(
  { min = Number.NEGATIVE_INFINITY, max = Number.POSITIVE_INFINITY }: NumberScrubTarget,
  from: number,
  by: number,
  steps: number,
): number {
  const places = Math.min(20, Math.max(placesOf(from), placesOf(by)));
  return Math.min(max, Math.max(min, Number((from + by * steps).toFixed(places))));
}

/** The step for the keys that are held, as NumberField's arrow keys have it. */
export function stepOf(
  { step = 1, smallStep = 0.1, largeStep = 10 }: NumberScrubTarget,
  { altKey, shiftKey }: { altKey: boolean; shiftKey: boolean },
): number {
  if (altKey) return smallStep;
  if (shiftKey) return largeStep;
  return step === "any" ? 1 : step;
}
