"use client";

import {
  Badge,
  Button,
  EmailField,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  type FormResult,
  InlineMessage,
  secondsToWait,
  useFormSubmit,
} from "glowyx-ui";
import { type ReactNode, type RefObject, useEffect, useRef, useState } from "react";
import type { labels as ourLabels } from "./settings-account-data";

export type Labels = typeof ourLabels;

/** What your server said. `errors` go by `email` and `phone`. Nothing in return counts as a success. */
// biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
export type Answer = Promise<FormResult<never> | void>;
interface Options {
  /** Aborted once nobody waits for the answer. */
  signal: AbortSignal;
}
type Refusal = Extract<FormResult, { ok: false }>;

/** Why it didn't work, in words. Only what came with none at all counts as no answer. */
export const whyNot = ({ message, errors, retryAfter }: Refusal, labels: Labels) =>
  message ||
  Object.values(errors ?? {})[0] ||
  (secondsToWait(retryAfter) === undefined ? labels.offline : labels.wait);

/** The answer to something that has no field: whatever is wrong is said below it. */
const inWords = async (answer: Answer, labels: Labels) => {
  const said = await answer;
  return said && !said.ok ? { ...said, errors: undefined, message: whyNot(said, labels) } : said;
};

/** What a button does, and what is said once that has worked. */
interface Act {
  run: (options: Options) => Answer;
  done: () => string;
}

/** Runs one thing at a time, and keeps what to say about it. */
export function useAct(labels: Labels, isSample: boolean) {
  const [note, setNote] = useState("");
  const { submit, pending, message, reset } = useFormSubmit<Act, never>(
    ({ run }, options) => inWords(run(options), labels),
    {
      onDone: (_, { done }) => {
        const said = done();
        setNote(isSample ? labels.sample : said);
      },
      offlineMessage: labels.offline,
    },
  );
  return {
    pending,
    act: (run: Act["run"], done: Act["done"]) => {
      setNote("");
      submit({ run, done });
    },
    say: setNote,
    /** Takes away what was said, as something else begins. */
    hush: () => {
      setNote("");
      reset();
    },
    said: (
      <InlineMessage
        size="md"
        tone={message ? "error" : isSample ? "info" : "success"}
        toneLabel={message ? labels.error : undefined}
        live="polite"
      >
        {message ?? note}
      </InlineMessage>
    ),
  };
}

/**
 * Puts the focus on a `data-part` of `root`, once what was pressed has gone and that has come. Whoever
 * has gone on to something else while the answer was on its way stays there.
 */
export function useFocusOn(root: RefObject<HTMLElement | null>) {
  const [wanted, setWanted] = useState<{ part: string }>();
  useEffect(() => {
    if (!wanted || !root.current) return;
    const { activeElement, body } = root.current.ownerDocument;
    if (activeElement && activeElement !== body) return;
    root.current.querySelector<HTMLElement>(`[data-part=${wanted.part}]`)?.focus();
  }, [wanted, root]);
  return (part: string) => setWanted({ part });
}

/** An address that breaks after the @ before it breaks anywhere else. */
export function Address({ children }: { children: string }) {
  const at = children.lastIndexOf("@") + 1;
  return (
    <span className="wrap-anywhere">
      {children.slice(0, at)}
      <wbr />
      {children.slice(at)}
    </span>
  );
}

interface LineProps {
  title: ReactNode;
  /** Whether it is confirmed, in a word, and whether that is good news. */
  state?: { label: string; isGood: boolean } | undefined;
  text?: ReactNode;
  /** Its buttons. */
  children?: ReactNode;
}

/** An address or a number, what is known about it, and what can be done with it. */
export function Line({ title, state, text, children }: LineProps) {
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="flex min-w-0 max-w-full flex-[1_1_14rem] flex-col gap-1">
        <p className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 font-medium text-sm">
          <span className="min-w-0">{title}</span>
          {state && (
            <Badge
              variant={state.isGood ? "secondary" : "outline"}
              className="wrap-anywhere h-auto max-w-full whitespace-normal"
            >
              {state.label}
            </Badge>
          )}
        </p>
        {text && <p className="text-pretty text-muted-foreground text-sm">{text}</p>}
      </div>
      {children && (
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">{children}</div>
      )}
    </div>
  );
}

/** For a button beside a long word: it takes a second line before it leaves the page. */
export const breaks = "wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal";

interface InPlaceProps {
  /** The name of its field, and of the error in an answer. */
  name: "email" | "phone";
  submitLabel: string;
  labels: Labels;
  /** Names the form. */
  title: string;
  onSend: (value: string, options: Options) => Answer;
  onDone: (value: string) => void;
  /** `isSent` says whether an answer was still to come: it may have worked all the same. */
  onCancel: (isSent: boolean) => void;
  children: ReactNode;
}

/** A form that opens in place. Escape and its second button close it, and what was there comes back. */
export function InPlace({
  name,
  submitLabel,
  labels,
  title,
  onSend,
  onDone,
  onCancel,
  children,
}: InPlaceProps) {
  const form = useRef<HTMLFormElement>(null);
  const { submit, pending, errors, message, retryAt } = useFormSubmit<string, never>(
    async (value, options) => {
      const said = await onSend(value, options);
      return said && !said.ok ? { ...said, retryAfter: secondsToWait(said.retryAfter) } : said;
    },
    { onDone: (_, value) => onDone(value), offlineMessage: labels.offline },
  );
  useEffect(() => {
    // Not the input that some fields keep out of sight for the form.
    form.current?.querySelector<HTMLElement>("input:not([type=hidden], [aria-hidden])")?.focus();
  }, []);
  return (
    <Form
      ref={form}
      aria-label={title}
      errors={errors}
      onKeyDown={(event) => {
        // A list of countries closes first.
        const isInList = !event.currentTarget.contains(event.target as Node);
        if (event.key !== "Escape" || event.defaultPrevented || isInList) return;
        event.stopPropagation();
        onCancel(pending);
      }}
      onFormSubmit={(values) => submit(String(values[name] ?? "").trim())}
      className="max-w-md gap-4"
    >
      {children}
      <InlineMessage size="md" tone="error" toneLabel={labels.error} live="assertive">
        {message ?? (retryAt === null ? null : labels.wait)}
      </InlineMessage>
      <div className="flex min-w-0 flex-wrap gap-2">
        <Button type="submit" size="sm" loading={pending} className={breaks}>
          {submitLabel}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => onCancel(pending)} className={breaks}>
          {labels.cancel}
        </Button>
      </div>
    </Form>
  );
}

interface EmailProps {
  label: string;
  hint: string;
  labels: Labels;
  /** What is wrong with an address that is whole, such as that somebody has it already. */
  refuse: (address: string) => string | null;
}

/** The field for an address. A slip in the part after the @ is offered to be put right. */
export function Email({ label, hint, labels, refuse }: EmailProps) {
  return (
    <Field
      name="email"
      validate={(value) => {
        const address = String(value).trim();
        return address ? refuse(address) : labels.noEmail;
      }}
    >
      <FieldLabel>{label}</FieldLabel>
      <EmailField
        aria-required
        autoComplete="email"
        suggestionText={labels.suggestion}
        labels={{
          invalid: labels.invalidEmail,
          use: labels.useEmail,
          keep: labels.keepEmail,
        }}
      />
      <FieldError />
      <FieldDescription>{hint}</FieldDescription>
    </Field>
  );
}

/** Two addresses are the same however their letters are written. */
export const isSame = (one: string, other: string) =>
  one.trim().toLowerCase() === other.trim().toLowerCase();
