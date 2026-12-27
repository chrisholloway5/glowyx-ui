"use client";

import { useEffect, useRef, useState } from "react";
import { useDeadline } from "./use-deadline.js";
import { type FormResult, useFormSubmit } from "./use-form-submit.js";
import { useRemembered } from "./use-remembered.js";
import { useStableCallback } from "./use-stable-callback.js";

/** What a server said to sending again. After a success too it may say how long to wait. */
export type ResendResult = FormResult | { ok: true; retryAfter?: number | undefined };

export interface UseResendOptions {
  /**
   * Has the mail or the code sent again. `signal` is aborted when nobody waits for the reply any more.
   * Nothing in return counts as a success. `retryAfter` in the reply, in seconds, replaces the wait.
   */
  // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
  send: (signal: AbortSignal) => Promise<ResendResult | void>;
  /** How long to wait after each mail, in seconds. Default `30`. */
  wait?: number | undefined;
  /** Waits that grow, in seconds: one for each mail, and the last for all that follow. Replaces `wait`. */
  waits?: readonly number[] | undefined;
  /**
   * Names what was sent, so that the wait goes on after a reload of the tab. Take the server's own id
   * or a hash, never the address itself. Without it, a reload starts the wait again.
   */
  id?: string | undefined;
  /** Whether the first mail has gone out already, so that the wait runs from the start. Default `true`. */
  startWaiting?: boolean | undefined;
  /**
   * Called with what `send` threw: no network, a 500, a mistake in the code. Without it, the error goes
   * to the console.
   */
  onError?: ((error: unknown) => void) | undefined;
  /**
   * The `message` when no answer came, or a refusal without a reason. Default `"That didn't work. Check
   * your connection and try again."`
   */
  offlineMessage?: string | undefined;
}

export interface UseResendReturn {
  /** Sends again. Does nothing while `pending` or `waiting`. The same function at every render. */
  resend: () => void;
  /** `true` until the reply is there. For Button's `loading`. */
  pending: boolean;
  /** `true` while it is too early to send again. */
  waiting: boolean;
  /** What is left of the wait in seconds, rounded up. 0 when it is over. */
  seconds: number;
  /** How often it was sent again since the component is on the page. */
  sent: number;
  /** Why it wasn't sent. `null` while there is nothing to say, and during a request. */
  message: string | null;
}

/** What is kept: a moment, never a number that is counted down. */
interface Wait {
  until: number;
  /** When that was decided. Missing in what an older version has left. */
  from?: number | undefined;
  /** How many mails have gone out, which finds the next of the `waits`. */
  mails: number;
}

const OFFLINE = "That didn't work. Check your connection and try again.";

const isSeconds = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

/** A wait that begins now. */
const waitOf = (seconds: number, mails: number): Wait => {
  const from = Date.now();
  return { until: from + seconds * 1000, from, mails };
};

function parseWait(raw: unknown): Wait | undefined {
  const { until, from, mails } = (raw ?? {}) as Partial<Wait>;
  if (!isSeconds(until) || !isSeconds(mails)) return undefined;
  if (!isSeconds(from)) return { until, mails };
  // The clock was put back since, perhaps by a day: then the wait begins again, and is no longer than it was.
  const back = Math.max(0, from - Date.now());
  return { until: until - back, from: from - back, mails };
}

/**
 * Lets people ask for a mail or a code again, after a wait that a reload doesn't start anew and that
 * the server can set. Only the moment when the wait ends is stored, in the tab's session.
 */
export function useResend(options: UseResendOptions): UseResendReturn {
  const { send, wait = 30, waits, id, startWaiting = true, onError } = options;
  const { offlineMessage = OFFLINE } = options;

  /** The wait after so many mails. */
  const waitAfter = (mails: number) => {
    const seconds = waits?.[Math.min(mails, waits.length) - 1] ?? wait;
    return isSeconds(seconds) ? seconds : 0;
  };

  const { value, setValue, known } = useRemembered<Wait | null>(id && `glowyx-resend-${id}`, {
    defaultValue: null,
    store: "session",
    parse: parseWait,
  });
  const { remaining, expired } = useDeadline(value?.until ?? null);

  // Until the first moment is set, as on a server, the whole wait stands there.
  const first = startWaiting ? waitAfter(1) : 0;
  const left = value ? Math.ceil((remaining ?? 0) / 1000) : first;
  const waiting = value ? !expired : first > 0;

  const begin = useStableCallback(() => {
    setValue((last) => last ?? waitOf(first, 1));
  });
  const none = known && value === null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: another id has a wait of its own
  useEffect(() => {
    if (none && startWaiting) begin();
  }, [none, id, startWaiting, begin]);

  const [sent, setSent] = useState(0);
  const { submit, pending, message, reset } = useFormSubmit<null>(
    async (_, { signal }) => {
      const reply: ResendResult = (await send(signal)) ?? { ok: true };
      // Meanwhile it is about another mail, or the page has gone.
      if (signal.aborted) return reply;
      const retryAfter = "retryAfter" in reply ? reply.retryAfter : undefined;
      if (reply.ok || (isSeconds(retryAfter) && retryAfter > 0)) {
        setValue((last) => {
          const mails = (last?.mails ?? 0) + (reply.ok ? 1 : 0);
          const seconds = isSeconds(retryAfter) ? retryAfter : waitAfter(mails);
          return waitOf(seconds, mails);
        });
      }
      if (reply.ok) return reply;
      // There are no fields here that could show what is wrong with them.
      return { ...reply, message: reply.message || Object.values(reply.errors ?? {})[0] };
    },
    { onDone: () => setSent((last) => last + 1), onError, offlineMessage },
  );

  const shown = useRef(id);
  useEffect(() => {
    if (shown.current === id) return;
    shown.current = id;
    reset();
    setSent(0);
  }, [id, reset]);

  const resend = useStableCallback(() => {
    // In a tab that slept, the wait can be over before the seconds have been drawn again.
    if (waiting && !(value && value.until <= Date.now())) return;
    submit(null);
  });

  return { resend, pending, waiting, seconds: left, sent, message };
}
