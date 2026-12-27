"use client";

import { useState } from "react";
import { messageNotSent } from "../lib/message-form-parts.js";
import { type FormResult, useFormSubmit } from "./use-form-submit.js";
import { useStableCallback } from "./use-stable-callback.js";

export type MessageFormStatus = "idle" | "pending" | "error" | "done";

/** What the fields hold, by their names. */
export interface MessageFormValues {
  name?: string | undefined;
  /** The address the answer goes to, without the spaces around it. */
  email?: string | undefined;
  phone?: string | undefined;
  company?: string | undefined;
  topic?: string | undefined;
  message?: string | undefined;
  /** The files as the form sends them: files, or the texts that a control of your own has for them. */
  files?: unknown | undefined;
  /** Fields of your own. */
  [name: string]: unknown;
}

/**
 * What your server said. Nothing when the message has arrived, or else what is wrong: with single
 * fields, by their names, and with the whole.
 */
export type MessageFormAnswer =
  // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing has sent it
  void | {
    ok?: boolean | undefined;
    errors?: Record<string, string> | undefined;
    message?: string | undefined;
  };

/**
 * Sends one message. `signal` is aborted when nobody waits for the answer any more. `formData` is all
 * that the form holds, for a server that takes a form.
 */
export type MessageFormSend = (
  values: MessageFormValues,
  details: { signal: AbortSignal; formData: FormData },
) => MessageFormAnswer | Promise<MessageFormAnswer>;

export interface MessageFormState {
  /** Default `"idle"`. */
  status?: MessageFormStatus | undefined;
  /** What was sent, for the fields and for the answer. */
  values?: MessageFormValues | undefined;
  /** What is wrong with single fields, by their names. */
  errors?: Record<string, string> | undefined;
  /** What is wrong with the whole. */
  message?: string | undefined;
}

export interface UseMessageFormOptions {
  /** Where it stands at the start, such as after a page that was sent without a script. */
  defaultState?: MessageFormState | undefined;
  /** Runs once a message has arrived. */
  onSent?: ((values: MessageFormValues) => void) | undefined;
  /** Runs with what `onSend` threw. Without it, that goes to the console. */
  onError?: ((error: unknown) => void) | undefined;
  /**
   * The `message` when no answer came. Default `"Your message wasn't sent. Check your connection and
   * try again. What you wrote is still here."`
   */
  failedMessage?: string | undefined;
}

export interface UseMessageFormReturn {
  status: MessageFormStatus;
  /** What was sent last. */
  values: MessageFormValues;
  /** What is wrong with single fields, for Form's `errors`. */
  errors: Record<string, string>;
  /** What is wrong with the whole. `null` while nothing is, and during a request. */
  message: string | null;
  /**
   * Sends the values, for Form's `onFormSubmit`. It does nothing while a request is under way. With
   * Form's second argument `formData` is that of the form, and else it is made of the values.
   */
  submit: (values: MessageFormValues, details?: { event?: Event | undefined }) => void;
  /** Begins anew: drops what was said, and a request under way. */
  reset: () => void;
}

/** One object, since Form takes a new one for a new reply and moves the focus. */
const none: Record<string, string> = {};
const isFilled = (record: object | undefined) => Object.keys(record ?? {}).length > 0;

const begin = ({ status = "idle", errors, message }: MessageFormState = {}) => ({
  status,
  errors: errors ?? none,
  message: message ?? null,
});

/** The values as a form would send them. */
function dataOf(values: MessageFormValues): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) {
    for (const one of Array.isArray(value) ? value : [value]) {
      if (one instanceof Blob) data.append(name, one);
      else if (one != null && one !== false) data.append(name, one === true ? "on" : String(one));
    }
  }
  return data;
}

/** What is wrong, or nothing where the message has arrived. */
function refusalOf(answer: MessageFormAnswer, sent: MessageFormValues): FormResult | undefined {
  if (!answer || answer.ok) return undefined;
  const errors: Record<string, string> = {};
  const rest = [answer.message];
  for (const [name, text] of Object.entries(answer.errors ?? {})) {
    // One for a field that isn't there would be said nowhere.
    if (Object.hasOwn(sent, name)) errors[name] = text;
    else rest.push(text);
  }
  const message = rest.filter(Boolean).join(" ");
  const isRefused = answer.ok === false || message || isFilled(errors);
  return isRefused ? { ok: false, errors, message } : undefined;
}

/** The state of a message, for a layout of your own: one request at a time, and an answer to it. */
export function useMessageForm(
  onSend: MessageFormSend | undefined,
  { defaultState, onSent, onError, failedMessage = messageNotSent }: UseMessageFormOptions = {},
): UseMessageFormReturn {
  /** What was so before anything was sent. */
  const [first, setFirst] = useState(() => begin(defaultState));
  const [values, setValues] = useState<MessageFormValues>(defaultState?.values ?? none);

  const request = useFormSubmit<{ values: MessageFormValues; formData: FormData }>(
    async ({ values, formData }, { signal }) => {
      setValues(values);
      try {
        return refusalOf(await onSend?.(values, { signal, formData }), values);
      } finally {
        // Not before there is a reply: Form moves the focus at the first change after a submit.
        setFirst(begin());
      }
    },
    {
      onError,
      offlineMessage: failedMessage,
      onDone: (_, { values }) => onSent?.(values),
    },
  );
  const { pending, done, submit } = request;
  const errors = isFilled(request.errors) ? request.errors : first.errors;
  const message = request.message ?? first.message;

  return {
    status: pending
      ? "pending"
      : done
        ? "done"
        : message || isFilled(errors)
          ? "error"
          : first.status,
    values,
    errors,
    message: pending ? null : message,
    submit: useStableCallback((given, details) => {
      const form = details?.event?.target as HTMLFormElement | null | undefined;
      const formData = form?.elements ? new FormData(form) : dataOf(given);
      const values = { ...given };
      if (typeof values.email === "string") values.email = values.email.trim();
      for (const name of Object.keys(values)) {
        const sent = formData.getAll(name);
        // A Field knows only the names of its files, and an input that nobody used sends an empty one.
        if (name === "files" || sent.some((one) => typeof one !== "string")) {
          values[name] = sent.filter((one) => typeof one === "string" || one.name || one.size);
        }
      }
      submit({ values, formData });
    }),
    reset: useStableCallback(() => {
      request.reset();
      setFirst(begin());
    }),
  };
}
