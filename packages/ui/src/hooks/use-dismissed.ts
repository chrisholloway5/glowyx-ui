"use client";

import { useCallback } from "react";
import { useStore } from "../lib/use-store.js";
import { type UseRememberedOptions, useRemembered } from "./use-remembered.js";

export interface UseDismissedOptions
  extends Pick<UseRememberedOptions<boolean>, "version" | "days" | "store" | "serverValue"> {
  /** After this moment it counts as dismissed for everybody. */
  until?: Date | undefined;
}

export interface UseDismissedReturn {
  /** `true` once somebody closed it, or `until` is over. */
  dismissed: boolean;
  /** `false` on a server, and until the stored answer has been read: draw nothing before that. */
  known: boolean;
  /** Closes it, now and at the next visits. */
  dismiss: () => void;
  /** Brings it back. */
  restore: () => void;
}

/** The longest a browser's timer waits. */
const LONGEST = 2 ** 31 - 1;

const yes = (raw: unknown) => (raw === true ? true : undefined);
const unknownYet = () => undefined;

/** Whether a moment is over. `undefined` on a server, whose clock isn't the reader's. */
function useOver(until: Date | undefined): boolean | undefined {
  const end = until?.getTime();
  const subscribe = useCallback(
    (onChange: () => void) => {
      const left = (end ?? 0) - Date.now();
      if (!(left > 0 && left < LONGEST)) return () => {};
      const timer = setTimeout(onChange, left + 1);
      return () => clearTimeout(timer);
    },
    [end],
  );
  return useStore(
    subscribe,
    () => end !== undefined && Date.now() >= end,
    end === undefined ? () => false : unknownYet,
  );
}

/**
 * Whether somebody has closed a thing, such as a banner, and until when that holds. Draw it only when
 * `known && !dismissed`, or one that was closed yesterday shows for a moment.
 */
export function useDismissed(
  key: string | undefined,
  options: UseDismissedOptions = {},
): UseDismissedReturn {
  const { until, version, days, store, serverValue } = options;
  const { value, setValue, forget, known } = useRemembered(key, {
    defaultValue: false,
    parse: yes,
    version,
    days,
    store,
    serverValue,
  });
  const over = useOver(until);
  const dismiss = useCallback(() => setValue(true), [setValue]);
  return {
    dismissed: value || over === true,
    known: known && (over !== undefined || serverValue !== undefined),
    dismiss,
    restore: forget,
  };
}
