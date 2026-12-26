"use client";

import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  memo,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useConnection } from "../../hooks/use-connection.js";
import { useDraft } from "../../hooks/use-draft.js";
import { useFormReset } from "../../hooks/use-form-reset.js";
import { type FormResult, useFormSubmit } from "../../hooks/use-form-submit.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { countText } from "../../lib/count-text.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { messageFormMail } from "../../lib/message-form-mail.js";
import { Alert } from "./alert.js";
import { Button } from "./button.js";
import { CharacterCount } from "./character-count.js";
import { Checkbox } from "./checkbox.js";
import { ErrorSummary } from "./error-summary.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form, type FormProps } from "./form.js";
import { FieldMark, FormActions, FormGrid, FormGridItem } from "./form-layout.js";
import { Input } from "./input.js";
import { NativeSelect, NativeSelectOption } from "./native-select.js";
import { Result, ResultActions, ResultDescription, ResultIcon, ResultTitle } from "./result.js";
import { SpamTrap } from "./spam-trap.js";
import { StatusButton } from "./status-button.js";
import { Textarea } from "./textarea.js";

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

const FAILED =
  "Your message wasn't sent. Check your connection and try again. What you wrote is still here.";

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
  { defaultState, onSent, onError, failedMessage = FAILED }: UseMessageFormOptions = {},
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

export interface MessageFormLabels {
  /** Default `"Name"`. */
  name: string;
  /** Default `"Email address"`. */
  email: string;
  /** Default `"Phone number"`. */
  phone: string;
  /** Default `"Company"`. */
  company: string;
  /** Default `"What is it about?"`. */
  topic: string;
  /** Default `"Message"`. */
  message: string;
  /** Default `"Files"`. */
  files: string;
  /** After the label of a field that may stay empty. Default `"(optional)"`. */
  optional: string;
  /** What a select says before there is an answer. Default `"Choose…"`. */
  choose: string;
  /** The line of a select that takes an answer back. Default `"No answer"`. */
  none: string;
  /** For a field that is empty and mustn't be, by its name and its kind. Default "Enter your name." and so on. */
  missing: (name: string, kind: string) => string;
  /** For what can't be an address. Default `"Check the address. It should look like name@example.com."` */
  invalid: string;
  /** For a text over its limit. Default `"This is too long. Shorten it to send it."` */
  tooLong: string;
  /**
   * How many characters are left near the limit. The number is below 0 when there are too many. Default
   * "12 characters left" and "3 characters too many".
   */
  left?: ((left: number) => string) | undefined;
  /** The limit, read out with the field. Default "Up to 4,000 characters". */
  limit?: ((max: number) => string) | undefined;
  /** Read out while a message is on its way. Default `"Sending…"`. */
  sending: string;
  /** When no answer came. Default "Your message wasn't sent. Check your connection and try again. …" */
  failed: string;
  /** Before one presses, without a connection. Default "You're offline. …" */
  offline: string;
  /** Offers the text as an email. Default "Or send it by email to hello@example.com. Your text goes along." */
  mail: (address: ReactNode) => ReactNode;
  /** The subject of that email, unless a topic is chosen. Default `"Message"`. */
  subject: string;
  /** Stands in it where a long text was cut. Default `"[The rest had no room here. Copy it from the form.]"` */
  cut: string;
  /** The title of the answer. Default `"We have your message"`. */
  sent: string;
  /** Default "The answer goes to ines@example.com." */
  answer: (email: ReactNode) => ReactNode;
  /** The button that brings an empty form. Default `"Send another"`. */
  again: string;
}

const missing: Record<string, string> = {
  name: "Enter your name.",
  email: "Enter your email address.",
  phone: "Enter your phone number.",
  company: "Enter your company.",
  topic: "Choose what it is about.",
  message: "Write your message.",
  files: "Choose a file.",
  select: "Choose an answer.",
  checkbox: "Tick the box to go on.",
};

const defaultLabels: MessageFormLabels = {
  name: "Name",
  email: "Email address",
  phone: "Phone number",
  company: "Company",
  topic: "What is it about?",
  message: "Message",
  files: "Files",
  optional: "(optional)",
  choose: "Choose…",
  none: "No answer",
  missing: (name, kind) => missing[name] ?? missing[kind] ?? "Fill in this field.",
  invalid: "Check the address. It should look like name@example.com.",
  tooLong: "This is too long. Shorten it to send it.",
  sending: "Sending…",
  failed: FAILED,
  offline: "You're offline. Go on writing, and send it when you're connected again.",
  mail: (address) => <>Or send it by email to {address}. Your text goes along.</>,
  subject: "Message",
  cut: "[The rest had no room here. Copy it from the form.]",
  sent: "We have your message",
  answer: (email) => <>The answer goes to {email}.</>,
  again: "Send another",
};

/** The fields that it knows by name. */
export type MessageFormFieldName =
  "name" | "email" | "phone" | "company" | "topic" | "message" | "files";

/** One field. With a name that the form knows, what you leave out is as the form has it. */
export interface MessageFormField {
  /** The key of its value, and its name in the form's data. */
  name: string;
  /** Default: the word the form has for it, or else its name. */
  label?: ReactNode | undefined;
  /**
   * `"text"`, `"email"`, `"tel"`, `"url"`, `"textarea"`, `"select"`, `"checkbox"`, `"files"`, or a key
   * of `controls`. Default `"text"`, also for a word that nobody knows.
   */
  kind?: string | undefined;
  /** A hint below the control, such as what you need it for. */
  description?: ReactNode | undefined;
  placeholder?: string | undefined;
  /** Default `false`, but `true` for `"name"`, `"email"` and `"message"`. */
  required?: boolean | undefined;
  /** What to say when it is empty and mustn't be. */
  requiredMessage?: string | undefined;
  /** For a select. A text is its own label. */
  options?:
    | readonly (
        | string
        | { value: string; label?: string | undefined; disabled?: boolean | undefined }
      )[]
    | undefined;
  /** The most characters of a text. In a text area they are counted near the limit. */
  maxLength?: number | undefined;
  /** What the browser may fill in, such as `"given-name"`. */
  autoComplete?: string | undefined;
  /** Whether it takes the whole row in the layout `"pairs"`. Default: a text area, files and a checkbox do. */
  span?: 1 | "full" | undefined;
  /** More props for its control, such as `{ accept: "image/*" }`. */
  props?: Readonly<Record<string, unknown>> | undefined;
}

/** What a control of your own gets, together with the `props` of its field. */
export interface MessageFormControlProps {
  name: string;
  // biome-ignore lint/suspicious/noExplicitAny: each control has a type of its own
  value: any; // eslint-disable-line -- as above
  // biome-ignore lint/suspicious/noExplicitAny: as above
  onValueChange: (value: any, ...details: any[]) => void; // eslint-disable-line -- as above
  required: boolean | undefined;
  size: FieldSize;
  placeholder?: string | undefined;
  /** Only for `"files"`, whose value is a list. */
  multiple?: true | undefined;
}

const known: Record<MessageFormFieldName, Omit<MessageFormField, "name">> = {
  name: { autoComplete: "name", required: true },
  email: { kind: "email", autoComplete: "email", required: true },
  phone: { kind: "tel", autoComplete: "tel" },
  company: { autoComplete: "organization" },
  topic: { kind: "select" },
  message: { kind: "textarea", required: true },
  files: { kind: "files" },
};

type Drawn = MessageFormField & { kind: string };

export interface MessageFormFieldsOwnProps {
  /**
   * The fields in order: names that the form knows, or fields of your own. Default `["name", "email",
   * "message"]`, with `"topic"` before the message if there are `topics`.
   */
  fields?: readonly (MessageFormFieldName | MessageFormField)[] | undefined;
  /** What the field `"topic"` offers. */
  topics?: MessageFormField["options"] | undefined;
  /** The most characters of the message. Longer ones can be typed, and aren't sent. Default `4000`. */
  maxMessage?: number | undefined;
  /** What the fields hold, by their names, when you keep it yourself. */
  values?: MessageFormValues | undefined;
  /** What they begin with, and go back to when the form is reset. */
  defaultValues?: MessageFormValues | undefined;
  /**
   * Runs at each change with everything that was typed, also in fields that have gone. `name` is that of
   * the field, and isn't there when all of them change.
   */
  onValuesChange?:
    | ((values: MessageFormValues, details: { name?: string | undefined }) => void)
    | undefined;
  /**
   * Kinds of your own: any component that takes `name`, `value` and `onValueChange`. One with the
   * name of a built-in kind takes its place.
   */
  controls?: Readonly<Record<string, (props: MessageFormControlProps) => ReactNode>> | undefined;
  /** Two fields beside each other where there is room for them, or one below the other. Default `"pairs"`. */
  layout?: "pairs" | "stacked" | undefined;
  /** The height of the controls: 32, 40 or 44px. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The words, for another language. */
  labels?: Partial<MessageFormLabels> | undefined;
}

export type MessageFormFieldsProps = MessageFormFieldsOwnProps &
  Omit<PartProps<"div">, "children" | keyof MessageFormFieldsOwnProps>;

/** Links in a sentence of the caller's. */
const links =
  "[:where(&)_:where(a)]:rounded-xs [:where(&)_:where(a)]:underline [:where(&)_:where(a)]:underline-offset-4 [:where(&)_:where(a)]:outline-ring [:where(&)_:where(a)]:focus-visible:outline-(length:--glowyx-ring-width,3px) [:where(&)_:where(a)]:focus-visible:outline-offset-2";

const isWide = ({ kind, span }: Drawn) =>
  span ? span === "full" : kind === "textarea" || kind === "files" || kind === "checkbox";

/** The fields that take a whole row: the wide ones, and one that is left without a neighbour. */
function wideOf(fields: readonly Drawn[]): Set<string> {
  const wide = new Set<string>();
  let alone: Drawn | undefined;
  const close = () => {
    if (alone && !alone.span) wide.add(alone.name);
    alone = undefined;
  };
  for (const field of fields) {
    if (isWide(field)) {
      close();
      wide.add(field.name);
    } else alone = alone ? undefined : field;
  }
  close();
  return wide;
}

/** What a field holds before anybody has touched it. */
const emptyOf = (kind: string) =>
  kind === "checkbox" ? false : kind === "files" ? [] : isTyped(kind) ? "" : null;
const isTyped = (kind: string) => /^(text|email|tel|url|textarea|select)$/.test(kind);

const drawnFrom = (
  { fields, topics, maxMessage = 4000, controls }: MessageFormFieldsOwnProps,
  words: MessageFormLabels,
): Drawn[] =>
  (fields ?? ["name", "email", ...(topics ? (["topic"] as const) : []), "message"]).map((given) => {
    const own = typeof given === "string" ? { name: given } : given;
    const name = own.name as MessageFormFieldName;
    const base = Object.hasOwn(known, name) ? known[name] : undefined;
    const field = {
      ...base,
      ...(name === "topic" && { options: topics }),
      ...(name === "message" && { maxLength: maxMessage }),
      ...own,
      label: own.label ?? (base ? words[name] : name),
    };
    const kind = field.kind ?? "text";
    const isKnown = isTyped(kind) || kind === "checkbox" || kind === "files" || controls?.[kind];
    // Nothing to choose from is a question that one answers in words.
    const isOpen = !isKnown || (kind === "select" && !field.options?.length);
    return { ...field, kind: isOpen ? "text" : kind };
  });

// Physical sides: text-right. An address and a number read from the left on every page, but stand at the page's start.

/** What the kinds of an input have in common on a page that reads from the right. */
const fromLeft = { dir: "ltr", className: "rtl:text-right" } as const;

/** One field as it would be written by hand. Drawn again only when something about it changes. */
const MessageField = memo(function MessageField({
  field,
  value,
  change,
  Control,
  size,
  words,
}: {
  field: Drawn;
  value: unknown;
  change: (name: string, value: unknown) => void;
  Control: ((props: MessageFormControlProps) => ReactNode) | undefined;
  size: FieldSize;
  words: MessageFormLabels;
}) {
  const { name, kind, label, description, placeholder, required, options, maxLength } = field;
  const root = useRef<HTMLDivElement>(null);
  const set = (next: unknown) => change(name, next);
  const text = typeof value === "string" ? value : "";
  const shared = { required, placeholder, autoComplete: field.autoComplete };

  const draw = () => {
    if (Control) {
      return (
        <Control
          name={name}
          value={value ?? emptyOf(kind)}
          onValueChange={set}
          required={required}
          size={size}
          {...(placeholder !== undefined && { placeholder })}
          {...(kind === "files" && { multiple: true })}
          {...field.props}
        />
      );
    }
    if (kind === "select") {
      return (
        <NativeSelect
          size={size}
          value={text}
          onValueChange={set}
          {...shared}
          placeholder={required ? (placeholder ?? words.choose) : undefined}
          {...field.props}
        >
          {!required && (
            <NativeSelectOption value="">
              {text ? words.none : (placeholder ?? words.choose)}
            </NativeSelectOption>
          )}
          {options?.map((option) => {
            const {
              value,
              label = value,
              disabled,
            } = typeof option === "string" ? { value: option } : option;
            return (
              <NativeSelectOption key={value} value={value} disabled={disabled}>
                {label}
              </NativeSelectOption>
            );
          })}
        </NativeSelect>
      );
    }
    if (kind === "textarea") {
      return (
        <>
          <Textarea
            autoGrow
            rows={name === "message" ? 6 : 3}
            value={text}
            onValueChange={set}
            {...shared}
            {...field.props}
            className={cn(
              fieldClasses.text[size],
              // Six lines, and as many as a window has room for with the button below them.
              name === "message" &&
                "min-h-[calc(6lh_+_2*var(--glowyx-textarea-pad,--spacing(2))_+_2px)]",
              "max-h-[60svh]",
              field.props?.className as string | undefined,
            )}
          />
          {maxLength !== undefined && (
            // It takes no room until it has something to say. In forced colours even text that can't be
            // seen gets a ground of its own, so it is clipped too.
            <CharacterCount
              max={maxLength}
              threshold={0.8}
              format={words.left && (({ left }) => words.left?.(left) ?? "")}
              limitLabel={words.limit?.(maxLength)}
              className="not-data-near:sr-only"
            />
          )}
        </>
      );
    }
    if (kind === "files") {
      return <Input type="file" multiple size={size} required={required} {...field.props} />;
    }
    return (
      <Input
        type={kind}
        size={size}
        value={text}
        onValueChange={set}
        maxLength={maxLength}
        {...(kind !== "text" && fromLeft)}
        {...shared}
        {...field.props}
      />
    );
  };

  const title = (
    <span data-slot="message-form-label" className={cn("min-w-0 wrap-anywhere", links)}>
      {label}
      {/* A box that may stay empty is no question left open. */}
      {!required && kind !== "checkbox" && (
        <>
          {" "}
          <FieldMark label={words.optional} className="ms-0" />
        </>
      )}
    </span>
  );

  return (
    <Field
      ref={root}
      name={name}
      validate={(value) => {
        const isEmpty = Array.isArray(value) ? value.length === 0 : !String(value || "").trim();
        if (required && isEmpty) return field.requiredMessage ?? words.missing(name, kind);
        if (kind === "email" && !Control) {
          const input = root.current?.querySelector("input");
          if (input?.validity.typeMismatch) return words.invalid;
        }
        const isLong = maxLength !== undefined && countText(String(value ?? "")) > maxLength;
        return isLong ? words.tooLong : null;
      }}
      // The error of a box begins under its label's text.
      className={
        kind === "checkbox" && !Control ? "[--glowyx-field-indent:--spacing(6)]" : undefined
      }
    >
      {kind === "checkbox" && !Control ? (
        <FieldLabel className="items-start font-normal">
          <Checkbox
            checked={value === true}
            onCheckedChange={set}
            required={required}
            {...field.props}
          />
          {title}
        </FieldLabel>
      ) : (
        <>
          <FieldLabel>{title}</FieldLabel>
          {draw()}
        </>
      )}
      {description && <FieldDescription className={links}>{description}</FieldDescription>}
      <FieldError />
    </Field>
  );
});

/** What was typed, whoever keeps it, and what changes it. */
function useValues<E extends Element>(
  {
    values,
    defaultValues = none,
    onValuesChange,
  }: Pick<MessageFormFieldsOwnProps, "values" | "defaultValues" | "onValuesChange">,
  forwardedRef: ForwardedRef<E>,
  first: MessageFormValues = defaultValues,
) {
  const { key, ref } = useFormReset(forwardedRef);
  const [own, setOwn] = useState(first);
  const [seen, setSeen] = useState(key);
  if (seen !== key) {
    setSeen(key);
    setOwn(defaultValues);
  }
  const stored = values ?? own;
  // Two controls may report before React renders once, as when a browser fills in an address.
  const latest = useRef(stored);
  useIsomorphicLayoutEffect(() => {
    latest.current = stored;
  });
  const put = useStableCallback((next: MessageFormValues, name?: string) => {
    latest.current = next;
    setOwn(next);
    onValuesChange?.(next, { name });
  });
  const change = useStableCallback((name: string, value: unknown) =>
    put({ ...latest.current, [name]: value }, name),
  );
  return { stored, latest, put, change, ref, resets: key };
}

const useWords = (labels: Partial<MessageFormLabels> | undefined) =>
  useMemo(() => ({ ...defaultLabels, ...labels }), [labels]);

/**
 * The fields of a Message Form without the form: put them in a `Form` of yours, as often as you like,
 * beside fields of your own. They keep what was typed also while `fields` changes.
 */
export const MessageFormFields = forwardRef<HTMLElement, MessageFormFieldsProps>(
  function MessageFormFields(
    {
      fields,
      topics,
      maxMessage,
      values,
      defaultValues,
      onValuesChange,
      controls,
      layout = "pairs",
      size = "md",
      labels,
      ...props
    },
    forwardedRef,
  ) {
    const own = useRef<HTMLElement>(null);
    const { stored, change, ref } = useValues(
      { values, defaultValues, onValuesChange },
      forwardedRef,
    );
    const words = useWords(labels);
    const drawn = useMemo(
      () => drawnFrom({ fields, topics, maxMessage, controls }, words),
      [fields, topics, maxMessage, controls, words],
    );

    // What somebody typed before React was there stands in the page, and React doesn't know of it.
    useIsomorphicLayoutEffect(() => {
      const selector = "input,select,textarea";
      for (const control of own.current?.querySelectorAll<HTMLInputElement>(selector) ?? []) {
        const { name, value } = control;
        const field = drawn.find((each) => each.name === name);
        if (!field || !isTyped(field.kind) || controls?.[field.kind]) continue;
        if (value !== (stored[name] ?? "")) change(name, value);
      }
    }, []);

    const cells = drawn.map((field) => (
      <MessageField
        key={field.name}
        field={field}
        value={stored[field.name]}
        change={change}
        Control={controls?.[field.kind]}
        size={size}
        words={words}
      />
    ));
    const wide = layout === "pairs" ? wideOf(drawn) : undefined;
    return usePart(
      "div",
      "message-form-fields",
      // relative holds what only a screen reader reads, or it would escape a box that scrolls.
      "relative min-w-0 [--message-form-gap:var(--glowyx-form-gap,var(--glowyx-gap-group,--spacing(6)))] empty:hidden",
      {
        ...props,
        children: wide ? (
          // Two of them with a gap for each are 28rem wide.
          <FormGrid
            minField="13rem"
            className="[&>[data-slot=form-grid-cells]]:gap-y-(--message-form-gap)"
          >
            {cells.map((cell, i) => (
              // Around every field, or one that gets a row to itself would lose the focus.
              <FormGridItem key={cell.key} span={wide.has(drawn[i]?.name ?? "") ? "full" : 1}>
                {cell}
              </FormGridItem>
            ))}
          </FormGrid>
        ) : (
          <div
            data-slot="message-form-column"
            className="flex min-w-0 flex-col gap-(--message-form-gap)"
          >
            {cells}
          </div>
        ),
      },
      useMergedRefs(own, ref),
      { "data-layout": layout, "data-size": size },
    );
  },
);

export interface MessageFormSentOwnProps {
  /** The address the answer goes to. Without it that sentence isn't there. */
  email?: string | undefined;
  /** What happens next, and when. */
  reply?: ReactNode | undefined;
  /** Brings an empty form. Without it there is no button. */
  onAgain?: (() => void) | undefined;
  /**
   * Moves the focus to the title once it is there, so that it is read out. For an answer that takes the
   * place of a form. Leave it off on a page that was loaded. Default `false`.
   */
  focusOnMount?: boolean | undefined;
  /** The level of its title as a heading. Default `2`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** The words, for another language: `sent`, `answer` and `again`. */
  labels?: Partial<MessageFormLabels> | undefined;
  /** More under the sentences, such as the text that was sent. */
  children?: ReactNode | undefined;
}

export type MessageFormSentProps = MessageFormSentOwnProps &
  Omit<PartProps<"div">, keyof MessageFormSentOwnProps>;

/** Says that the message has arrived, where the answer goes to and what comes next. */
export const MessageFormSent = forwardRef<HTMLElement, MessageFormSentProps>(
  function MessageFormSent(
    {
      email,
      reply,
      onAgain,
      focusOnMount,
      headingLevel = 2,
      labels,
      className,
      children,
      ...props
    },
    ref,
  ) {
    const words = useWords(labels);
    const Heading = `h${headingLevel}` as "h2";
    const answer = useRef<HTMLElement>(null);
    // The button was at the foot of the form, and the answer is where the form began.
    // biome-ignore lint/correctness/useExhaustiveDependencies: only once, as it appears
    useEffect(() => {
      if (!focusOnMount) return;
      const frame = requestAnimationFrame(() =>
        answer.current?.scrollIntoView?.({ block: "nearest" }),
      );
      return () => cancelAnimationFrame(frame);
      // eslint-disable-next-line -- what it depends on is chosen on purpose
    }, []);
    return (
      <Result
        ref={useMergedRefs(answer, ref)}
        data-slot="message-form-sent"
        size="md"
        // The title says it already.
        statusLabel={null}
        focusOnMount={focusOnMount}
        className={cn("mx-0 max-w-none items-start text-start", className)}
        {...props}
      >
        <ResultIcon />
        <ResultTitle render={<Heading />} className="mt-4 px-0">
          {words.sent}
        </ResultTitle>
        {(email || reply) && (
          <ResultDescription className={links}>
            {email &&
              words.answer(
                <bdi data-slot="message-form-email" className="wrap-anywhere text-foreground">
                  {email}
                </bdi>,
              )}
            {email && reply && " "}
            {reply}
          </ResultDescription>
        )}
        {children && (
          <div data-slot="message-form-details" className="mt-4 w-full min-w-0 text-sm">
            {children}
          </div>
        )}
        {onAgain && (
          <ResultActions className="mt-5 justify-start">
            <Button variant="outline" onClick={onAgain}>
              {words.again}
            </Button>
          </ResultActions>
        )}
      </Result>
    );
  },
);

export interface MessageFormOwnProps extends MessageFormFieldsOwnProps {
  /**
   * Sends the message. Return the promise of your request. It resolves with nothing when the message has
   * arrived, or with `{ errors, message }`. Without it the browser posts the form to `action`.
   */
  onSend?: MessageFormSend | undefined;
  /** Runs once a message has arrived. */
  onSent?: ((values: MessageFormValues) => void) | undefined;
  /** Runs with what `onSend` threw. Without it, that goes to the console. */
  onError?: ((error: unknown) => void) | undefined;
  /** The words of the button. Default `"Send message"`. */
  sendLabel?: ReactNode | undefined;
  /** What happens next, and when, such as "We answer within two working days." It stands at the button and in the answer. */
  reply?: ReactNode | undefined;
  /** What you do with what people write, with a link to your notice. It stands at the button. */
  privacy?: ReactNode | undefined;
  /** Your address. If sending fails, a link opens the visitor's mail program with the same text. */
  mailTo?: string | undefined;
  /**
   * Keeps what was typed under this name until the tab is closed, and has it back after a reload. Files
   * are left out. Default `false`.
   */
  keepDraft?: string | false | undefined;
  /** Puts a `SpamTrap` into the form. Your server judges `formData` with `readSpamTrap`. Default `false`. */
  trap?: boolean | undefined;
  /** What your server said to a form that was sent without a script. */
  defaultState?: MessageFormState | undefined;
  /** More in the answer, such as the text that was sent. */
  sentDetails?: ReactNode | ((values: MessageFormValues) => ReactNode) | undefined;
  /** The level of the answer's title as a heading. Default `2`. */
  headingLevel?: MessageFormSentOwnProps["headingLevel"] | undefined;
  /** Stands between the fields and the button, such as more fields. */
  children?: ReactNode | undefined;
}

export type MessageFormProps = MessageFormOwnProps &
  Omit<FormProps, keyof MessageFormOwnProps | "errors" | "onFormSubmit">;

/** What was filled in as people would read it: the words of an option, and nothing for a file or a tick. */
function wordsOf(value: unknown, options?: MessageFormField["options"]): string {
  const chosen = options?.find((option) => typeof option !== "string" && option.value === value);
  if (typeof chosen === "object" && chosen.label) return chosen.label;
  const parts = (Array.isArray(value) ? value : [value]).filter((one) =>
    /^(string|number)$/.test(typeof one),
  );
  return parts.join(", ").trim();
}

/** A line of a prepared email for each field but the topic and the message, which have their own places. */
function factsOf(fields: readonly Drawn[], values: MessageFormValues): [string, string][] {
  return Object.entries(values).flatMap(([name, value]) => {
    const field = fields.find((each) => each.name === name);
    const said = wordsOf(value, field?.options);
    if (!said || /^(topic|message|files)$/.test(name)) return [];
    const label = typeof field?.label === "string" ? field.label.replace(/[\s:]+$/, "") : name;
    return [[label, said]];
  });
}

/** Whether it comes back from a store as it went in. A date or a file doesn't. */
const isPlain = (value: unknown): boolean =>
  Array.isArray(value) ? value.every(isPlain) : typeof value !== "object" || value === null;

/**
 * A contact form: its fields and their errors, sending it, and the answer in its place. `ref` and every
 * other prop go to the `Form`.
 */
export const MessageForm = forwardRef<HTMLFormElement, MessageFormProps>(function MessageForm(
  {
    onSend,
    onSent,
    onError,
    fields,
    topics,
    maxMessage,
    values,
    defaultValues,
    onValuesChange,
    controls,
    layout = "pairs",
    size = "md",
    sendLabel = "Send message",
    reply,
    privacy,
    mailTo,
    keepDraft = false,
    trap = false,
    defaultState,
    sentDetails,
    headingLevel,
    labels,
    children,
    action,
    className,
    ...props
  },
  forwardedRef,
) {
  const words = useWords(labels);
  const { stored, latest, put, change, ref, resets } = useValues(
    { values, defaultValues, onValuesChange },
    forwardedRef,
    { ...defaultValues, ...defaultState?.values },
  );
  const drawn = useMemo(
    () => drawnFrom({ fields, topics, maxMessage, controls }, words),
    [fields, topics, maxMessage, controls, words],
  );
  const hasFiles = drawn.some(({ kind }) => kind === "files");

  const draft = useDraft({
    key: keepDraft || undefined,
    values: Object.fromEntries(Object.entries(stored).filter(([, value]) => isPlain(value))),
    store: "session",
  });
  const form = useMessageForm(onSend, {
    defaultState,
    onError,
    failedMessage: words.failed,
    onSent(sent) {
      draft.clear();
      onSent?.(sent);
    },
  });
  const { status, message, reset } = form;
  const isDone = status === "done";

  // It is their own text in their own tab, so nobody has to be asked.
  const takeDraft = useStableCallback(() => {
    const before = latest.current;
    const kept = draft.restore();
    // What somebody has typed meanwhile is newer.
    const typed = Object.entries(before).filter(
      ([name, value]) => value && value !== defaultValues?.[name],
    );
    put({ ...kept, ...Object.fromEntries(typed) });
  });
  const hasDraft = draft.found !== null;
  useEffect(() => {
    if (hasDraft) takeDraft();
  }, [hasDraft, takeDraft]);

  // What a server said was about values that a reset has taken away.
  const forget = useStableCallback(() => {
    if (status !== "pending") reset();
  });
  useEffect(() => {
    if (resets > 0) forget();
  }, [resets, forget]);

  /** An answer that was in the page from the start takes no focus. */
  const [isSent, setIsSent] = useState(false);
  const isAwake = useHydrated();
  /** Counts the forms: "Send another" brings a new one, whose fields nobody has got wrong yet. */
  const [round, setRound] = useState(0);
  const body = useRef<HTMLDivElement>(null);
  useIsomorphicLayoutEffect(() => {
    if (round === 0) return;
    const selector = "input:not([type=hidden],[aria-hidden=true]),select,textarea";
    body.current?.querySelector<HTMLElement>(selector)?.focus();
  }, [round]);

  const isOffline = useConnection().status === "offline";
  const { announce, region } = useAnnounce();
  const news = status === "pending" ? words.sending : isOffline ? words.offline : "";
  // An answer that comes at once takes it back before anybody hears it.
  useEffect(() => announce(news), [news, announce]);

  // It keeps its room while the next try is under way, so that the button stays under the finger.
  const [problem, setProblem] = useState(message);
  if (status !== "pending" && problem !== message) setProblem(message);

  const own = { fields, topics, maxMessage, controls, layout, size, labels };
  const mail = () => {
    // What it holds now, and what fields of yours held when it was sent.
    const now = { ...form.values, ...stored };
    const topic = drawn.find(({ name }) => name === "topic");
    return messageFormMail({
      to: mailTo ?? "",
      subject: wordsOf(now.topic, topic?.options) || words.subject,
      facts: factsOf(drawn, now),
      text: String(now.message ?? ""),
      cut: words.cut,
    });
  };

  return (
    <Form
      key={round}
      ref={ref}
      data-slot="message-form"
      data-layout={layout}
      data-size={size}
      data-status={status}
      aria-label={props["aria-labelledby"] || typeof sendLabel !== "string" ? undefined : sendLabel}
      // Until the script is there, the browser says what is missing.
      noValidate={isAwake}
      action={action}
      // Without a script a form would put its text into the page's address. React sees to a function itself.
      {...(typeof action !== "function" && {
        method: "post",
        encType: hasFiles ? "multipart/form-data" : undefined,
      })}
      errors={form.errors}
      onFormSubmit={
        onSend &&
        ((given, details) => {
          setIsSent(true);
          const sent: MessageFormValues = { ...given };
          for (const { name, kind } of drawn) {
            // A control of yours may hold more than the text that its Field knows.
            if (controls?.[kind]) sent[name] = stored[name] ?? emptyOf(kind);
          }
          form.submit(sent, details);
        })
      }
      className={mergeClassName("grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-0", className)}
      {...props}
    >
      {trap && <SpamTrap />}
      <div
        ref={body}
        data-slot="message-form-body"
        className="col-start-1 row-start-1 flex min-w-0 flex-col gap-(--glowyx-form-gap,var(--glowyx-gap-group,--spacing(6)))"
        // It keeps its place under the answer, so that nothing below it jumps.
        style={isDone ? { visibility: "hidden", opacity: 0 } : undefined}
      >
        {(drawn.length > 3 || children) && (
          // Three can be seen at a glance.
          <ErrorSummary focus="none" size="sm" className="not-has-[li:nth-child(4)]:hidden" />
        )}
        <MessageFormFields
          {...own}
          values={stored}
          onValuesChange={(next, { name = "" }) => change(name, next[name])}
        />
        {children}
        {isOffline && !problem && (
          // The region below says it, since one that comes with its text is often not read.
          <Alert role="none" variant="warning" appearance="soft" size="sm">
            {words.offline}
          </Alert>
        )}
        {problem && (
          <Alert
            variant="error"
            appearance="soft"
            size="sm"
            data-slot="message-form-problem"
            className={cn(status === "pending" && "invisible", links)}
          >
            <p data-slot="message-form-message">{problem}</p>
            {mailTo && (
              <p data-slot="message-form-mail">
                {words.mail(
                  <a data-slot="message-form-address" href={mail()}>
                    {mailTo}
                  </a>,
                )}
              </p>
            )}
          </Alert>
        )}
        <FormActions>
          <StatusButton
            type="submit"
            size={size}
            status={status === "pending" ? "pending" : "idle"}
          >
            {sendLabel}
          </StatusButton>
          {(reply || privacy) && (
            <p
              data-slot="message-form-note"
              className={cn(
                "wrap-break-word min-w-0 flex-1 basis-56 text-pretty text-muted-foreground text-sm max-sm:basis-auto",
                links,
              )}
            >
              {reply}
              {reply && privacy && " "}
              {privacy}
            </p>
          )}
        </FormActions>
        {region}
      </div>
      {isDone && (
        <MessageFormSent
          email={form.values.email}
          reply={reply}
          focusOnMount={isSent}
          headingLevel={headingLevel}
          labels={labels}
          onAgain={() => {
            put(defaultValues ?? none);
            reset();
            setRound(round + 1);
          }}
          className="col-start-1 row-start-1 self-start"
        >
          {typeof sentDetails === "function" ? sentDetails(form.values) : sentDetails}
        </MessageFormSent>
      )}
    </Form>
  );
});
