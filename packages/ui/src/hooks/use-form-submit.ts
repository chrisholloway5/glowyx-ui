"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** What a server said to a form. */
export type FormResult<Data = unknown> =
  | {
      ok: true;
      /** What `onDone` gets, such as the id of what was made. */
      data?: Data | undefined;
    }
  | {
      ok: false;
      /** What is wrong with single fields, by the `name` of the Field. */
      errors?: Record<string, string> | undefined;
      /** What is wrong with the whole: a refusal, a limit. */
      message?: string | undefined;
      /** After how many seconds it may be tried again. */
      retryAfter?: number | undefined;
      /** The server wants to know first who is there: see `useStepUp`. */
      stepUp?: boolean | undefined;
      /** The person called it off, so there is nothing to say. */
      canceled?: boolean | undefined;
    };

/**
 * Sends a form's values. `signal` is aborted when nobody waits for the reply any more. Nothing in
 * return counts as a success.
 */
export type SubmitAction<Values = Record<string, unknown>, Data = unknown> = (
  values: Values,
  options: { signal: AbortSignal },
  // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
) => Promise<FormResult<Data> | void>;

export interface UseFormSubmitOptions<Values = Record<string, unknown>, Data = unknown> {
  /** Called after each success, with the reply's `data` and the values that were sent. */
  onDone?: ((data: Data | undefined, values: Values) => void) | undefined;
  /**
   * Called with what the action threw: no network, a 500, a mistake in the code. Without it, the error
   * goes to the console.
   */
  onError?: ((error: unknown) => void) | undefined;
  /**
   * The `message` when no answer came, or one without a reason. Default `"That didn't work. Check your
   * connection and try again. What you entered is still here."`
   */
  offlineMessage?: string | undefined;
  /**
   * Keeps `pending` after a success, for a form that leads to another page: nobody can press again
   * while that page loads. It ends when somebody comes back to the form. Default `false`.
   */
  holdOnSuccess?: boolean | undefined;
}

export interface UseFormSubmitReturn<Values = Record<string, unknown>> {
  /** Sends the values, for Form's `onFormSubmit`. Does nothing while `pending`. */
  submit: (values: Values) => void;
  /** `true` until the reply is there. For Button's `loading`. */
  pending: boolean;
  /**
   * What is wrong with single fields, for Form's `errors`. A new object with each reply, so that Form
   * moves the focus each time, and the old one until then.
   */
  errors: Record<string, string>;
  /** What is wrong with the whole. `null` while there is nothing to say, and during a request. */
  message: string | null;
  /** When it may be tried again, as a time stamp for `useDeadline`. `null` without a limit. */
  retryAt: number | null;
  /** `true` after a success, until the next `submit` or `reset`. */
  done: boolean;
  /** Drops the request under way and what the last one said. The fields keep their values. */
  reset: () => void;
}

type State = Omit<UseFormSubmitReturn, "submit" | "reset">;

const OFFLINE =
  "That didn't work. Check your connection and try again. What you entered is still here.";

const start: State = { pending: false, errors: {}, message: null, retryAt: null, done: false };

/** What a refusal leaves behind. */
function refusal(result: Extract<FormResult, { ok: false }>, offlineMessage: string): State {
  const { errors, message, retryAfter } = result;
  const wait = retryAfter !== undefined && Number.isFinite(retryAfter) && retryAfter > 0;
  // A refusal without a word would look as if the button were broken.
  const silent = !message && !wait && Object.keys(errors ?? {}).length === 0;
  return {
    ...start,
    errors: { ...errors },
    message: message || (silent ? offlineMessage : null),
    retryAt: wait ? Date.now() + retryAfter * 1000 : null,
  };
}

/**
 * Sends a form once, however often it is pressed, and sorts the reply into what Form, Button and a
 * notice take. What was typed is neither kept nor changed.
 */
export function useFormSubmit<Values = Record<string, unknown>, Data = unknown>(
  action: SubmitAction<Values, Data>,
  options: UseFormSubmitOptions<Values, Data> = {},
): UseFormSubmitReturn<Values> {
  const [state, setState] = useState(start);
  const latest = useRef({ action, options });
  useEffect(() => {
    latest.current = { action, options };
  });

  /** The request under way. In a ref, since two presses can come before React renders. */
  const running = useRef<AbortController | null>(null);
  /** Whether the last request was a success that leads away. */
  const held = useRef(false);

  const submit = useCallback((values: Values) => {
    if (running.current || held.current) return;
    const request = new AbortController();
    running.current = request;
    setState((last) => ({ ...start, errors: last.errors, pending: true }));

    const send = async () => {
      let result: FormResult<Data> = { ok: true };
      let failure: { error: unknown } | undefined;
      try {
        const reply = await latest.current.action(values, { signal: request.signal });
        if (reply) result = reply;
      } catch (error) {
        failure = { error };
      }
      // Dropped meanwhile, by reset or because the form has gone.
      if (running.current !== request) return;
      running.current = null;

      const { onDone, onError, offlineMessage = OFFLINE, holdOnSuccess } = latest.current.options;
      if (failure) {
        setState(refusal({ ok: false }, offlineMessage));
        if (onError) onError(failure.error);
        else console.error(failure.error);
      } else if (result.ok) {
        held.current = holdOnSuccess === true;
        setState({ ...start, errors: {}, pending: held.current, done: true });
        onDone?.(result.data, values);
      } else if (result.canceled) {
        setState((last) => ({ ...last, pending: false }));
      } else {
        setState(refusal(result, offlineMessage));
      }
    };
    void send();
  }, []);

  /** Lets go of the request under way and of a success that holds the form. */
  const drop = useCallback(() => {
    running.current?.abort();
    running.current = null;
    held.current = false;
  }, []);

  const reset = useCallback(() => {
    drop();
    setState({ ...start, errors: {} });
  }, [drop]);

  useEffect(() => {
    const release = () => setState((last) => (last.pending ? { ...last, pending: false } : last));
    // A page that was only hidden, as React's Activity does, comes back with its state.
    release();
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted || !held.current) return;
      held.current = false;
      release();
    };
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      drop();
    };
  }, [drop]);

  return { ...state, submit, reset };
}
