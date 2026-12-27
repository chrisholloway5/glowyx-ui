"use client";

import { cn } from "cn";
import { CircleCheckIcon, MailCheckIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useFormSubmit } from "../../hooks/use-form-submit.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { linkTo } from "../../lib/script-address.js";
import { Checkbox } from "./checkbox.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form, type FormProps } from "./form.js";
import { Input } from "./input.js";
import { InputGroup, InputGroupInput } from "./input-group.js";
import { SpamTrap } from "./spam-trap.js";
import { StatusButton } from "./status-button.js";

/** `confirm`: a link in a mail has to be pressed first. `done`: nothing is left to do. */
export type SignupFormStatus = "idle" | "pending" | "error" | "confirm" | "done";

export interface SignupFormValues {
  /** The address, without the spaces around it. */
  email: string;
  /** Whether the box with your sentence is ticked. Only there with `consent`. */
  consent?: boolean | undefined;
  /** What somebody chose in a layout of your own. */
  topics?: string[] | undefined;
}

/** What your server said. Nothing at all, and the address is on the list. */
export interface SignupFormAnswer {
  /** Whether it has sent a mail with a link that has to be pressed first. */
  confirm?: boolean | undefined;
  /** Why it didn't work, in words for people to read. An empty text says it in the form's own words. */
  error?: string | undefined;
}

// biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing has signed them up
type Answered = void | SignupFormAnswer;

/**
 * Sends one address. `signal` is aborted when nobody waits for the answer any more. `formData` is all
 * that the form holds, for a server that takes a form.
 */
export type SignupFormSubscribe = (
  values: SignupFormValues,
  details: { signal: AbortSignal; formData: FormData },
) => Answered | Promise<Answered>;

export interface SignupFormState {
  /** Default `"idle"`. */
  status?: SignupFormStatus | undefined;
  /** The address in the field and in the answer. */
  email?: string | undefined;
  /** What is wrong, with the status `"error"`. */
  error?: string | undefined;
}

export interface UseSignupFormOptions {
  /** Where it stands at the start, such as after a page that was sent without a script. */
  defaultState?: SignupFormState | undefined;
  /** Runs with what `onSubscribe` threw. Without it, that goes to the console. */
  onError?: ((error: unknown) => void) | undefined;
  /** The `error` when no answer came. Default `"That didn't work. Check your connection and try again."` */
  failedMessage?: string | undefined;
}

export interface UseSignupFormReturn {
  status: SignupFormStatus;
  /** The address that was sent last. */
  email: string;
  /** What is wrong, in words. `null` while nothing is, and during a request. */
  error: string | null;
  /** The same for Form's `errors`, if it is about the address: it leads the focus back to the field. */
  errors: Record<string, string>;
  /**
   * Sends the address, for Form's `onFormSubmit`. It does nothing while a request is under way. With
   * Form's second argument `formData` is that of the form, and else it is made of the values.
   */
  submit: (values: SignupFormValues, details?: { event?: Event | undefined }) => void;
  /** Leads back from the answer to the field. */
  edit: () => void;
}

const FAILED = "That didn't work. Check your connection and try again.";

/** All that the form of this event holds, or the values alone where no form was sent. */
function formDataOf(values: SignupFormValues, event: Event | undefined): FormData {
  const form = event?.target as HTMLFormElement | null | undefined;
  if (form?.elements) return new FormData(form);
  const data = new FormData();
  data.append("email", values.email);
  if (values.consent) data.append("consent", "on");
  for (const topic of values.topics ?? []) data.append("topics", topic);
  return data;
}

/** One object, since Form takes a new one for a new reply and moves the focus. */
const none: Record<string, string> = {};

const begin = ({ status = "idle", error }: SignupFormState = {}) => ({
  status,
  errors: status === "error" && error ? { email: error } : none,
});

/** The state of a signup, for a layout of your own: one request at a time, and an answer to it. */
export function useSignupForm(
  onSubscribe: SignupFormSubscribe | undefined,
  { defaultState, onError, failedMessage = FAILED }: UseSignupFormOptions = {},
): UseSignupFormReturn {
  /** What was so before anything was sent. */
  const [first, setFirst] = useState(() => begin(defaultState));
  const [email, setEmail] = useState(defaultState?.email ?? "");
  const [answer, setAnswer] = useState<"confirm" | "done">("done");

  const request = useFormSubmit<{ values: SignupFormValues; formData: FormData }>(
    async ({ values, formData }, { signal }) => {
      // Here and not in `submit`, which may be called while another address is under way.
      setEmail(values.email);
      try {
        const { confirm, error } = (await onSubscribe?.(values, { signal, formData })) || {};
        if (typeof error === "string") {
          return { ok: false, errors: error ? { email: error } : undefined };
        }
        setAnswer(confirm ? "confirm" : "done");
      } finally {
        // Not before there is a reply: Form moves the focus at the first change after a submit.
        setFirst(begin());
      }
    },
    { onError, offlineMessage: failedMessage },
  );
  const { pending, done, message, submit, reset } = request;
  const errors = request.errors.email ? request.errors : first.errors;
  const error = errors.email ?? message;

  return {
    status: pending ? "pending" : done ? answer : error ? "error" : first.status,
    email,
    error: pending ? null : error,
    errors,
    submit: useStableCallback((values, details) => {
      const clean = { ...values, email: String(values.email ?? "").trim() };
      submit({ values: clean, formData: formDataOf(clean, details?.event) });
    }),
    edit: useStableCallback(() => {
      reset();
      setFirst(begin());
    }),
  };
}

export interface SignupFormLabels {
  /** For a press with nothing in the field. Default `"Enter your email address."` */
  empty: string;
  /** For what can't be an address. Default `"Check the address. It should look like name@example.com."` */
  invalid: string;
  /** For a box that isn't ticked. Default `"Tick the box to go on."` */
  consent: string;
  /** When no answer came. Default `"That didn't work. Check your connection and try again."` */
  failed: string;
  /** The answer when a link has to be pressed. Default "We've sent a link to ines@example.com. Press it to finish." */
  confirm: (email: ReactNode) => ReactNode;
  /** The answer when it is done. Default "Thank you. We'll write to ines@example.com." */
  done: (email: ReactNode) => ReactNode;
  /** Before the button that leads back. Default `"Not your address?"` */
  wrong: string;
  /** The button that leads back. Default `"Change it"`. */
  edit: string;
  /** The link of `privacyHref`. Default `"Privacy"`. */
  privacy: string;
}

const defaultLabels: SignupFormLabels = {
  empty: "Enter your email address.",
  invalid: "Check the address. It should look like name@example.com.",
  consent: "Tick the box to go on.",
  failed: FAILED,
  confirm: (email) => <>We've sent a link to {email}. Press it to finish.</>,
  done: (email) => <>Thank you. We'll write to {email}.</>,
  wrong: "Not your address?",
  edit: "Change it",
  privacy: "Privacy",
};

/** Links in a sentence of the caller's, and ours beside it. */
const links =
  "[:where(&)_:where(a)]:rounded-xs [:where(&)_:where(a)]:underline [:where(&)_:where(a)]:underline-offset-4 [:where(&)_:where(a)]:outline-ring [:where(&)_:where(a)]:focus-visible:outline-(length:--glowyx-ring-width,3px) [:where(&)_:where(a)]:focus-visible:outline-offset-2";

export interface SignupFormNoteOwnProps {
  /** The address of your privacy notice, for a link after the text. */
  privacyHref?: string | undefined;
  /** The words of that link. Default `"Privacy"`. */
  privacyLabel?: string | undefined;
}

export type SignupFormNoteProps = SignupFormNoteOwnProps & PartProps<"p">;

/** One quiet sentence on what comes and how often. */
export const SignupFormNote = forwardRef<HTMLElement, SignupFormNoteProps>(function SignupFormNote(
  { privacyHref, privacyLabel = defaultLabels.privacy, children, ...props },
  ref,
) {
  return usePart(
    "p",
    "signup-form-note",
    cn("wrap-break-word text-pretty text-muted-foreground text-sm", links),
    {
      ...props,
      children: (
        <>
          {children}
          {privacyHref && (
            <>
              {" "}
              <a data-slot="signup-form-privacy" {...linkTo(privacyHref)}>
                {privacyLabel}
              </a>
            </>
          )}
        </>
      ),
    },
    ref,
  );
});

export interface SignupFormDoneOwnProps {
  /** Whether a link in a mail has to be pressed first, or nothing is left to do. Default `"confirm"`. */
  status?: "confirm" | "done" | undefined;
  /** The address that was sent. */
  email: string;
  /** Leads back to the field. Without it there is no button. */
  onEdit?: (() => void) | undefined;
  /**
   * Moves the focus to the sentence once it is there, so that it is read out. For an answer that takes
   * the place of a form. Leave it off on a page that was loaded. Default `false`.
   */
  focusOnMount?: boolean | undefined;
  /** The words, for another language: `confirm`, `done`, `wrong` and `edit`. */
  labels?: Partial<SignupFormLabels> | undefined;
}

export type SignupFormDoneProps = SignupFormDoneOwnProps & Omit<PartProps<"div">, "children">;

/** What to do next, in place of the field. */
export const SignupFormDone = forwardRef<HTMLElement, SignupFormDoneProps>(function SignupFormDone(
  { status = "confirm", email, onEdit, focusOnMount = false, labels, ...props },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const sentence = useRef<HTMLParagraphElement>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: only once, as it appears
  useEffect(() => {
    if (!focusOnMount) return;
    // After the first paint, and after a dialog that has just lost its focused button has seen to it.
    const frame = requestAnimationFrame(() => sentence.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line -- what it depends on is chosen on purpose
  }, []);

  const Icon = status === "done" ? CircleCheckIcon : MailCheckIcon;
  return usePart(
    "div",
    "signup-form-done",
    "flex min-w-0 items-start gap-2.5 text-sm",
    {
      ...props,
      children: (
        <>
          <Icon
            aria-hidden="true"
            data-slot="signup-form-icon"
            // As high as a line, so that it stands at the first one.
            className={cn(
              "h-[1lh] w-5 shrink-0",
              status === "done" ? "text-success" : "text-muted-foreground",
            )}
          />
          <div data-slot="signup-form-answer" className="flex min-w-0 flex-col items-start gap-0.5">
            <p
              ref={sentence}
              data-slot="signup-form-sentence"
              tabIndex={focusOnMount ? -1 : undefined}
              // Off the letters, and with small corners: the page's own may be so round that they cut the first one.
              className="max-w-full rounded-xs text-pretty text-foreground outline-ring focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-offset-2"
            >
              {words[status](
                <bdi data-slot="signup-form-email" className="wrap-anywhere font-medium">
                  {email}
                </bdi>,
              )}
            </p>
            {onEdit && (
              <p data-slot="signup-form-wrong" className="text-muted-foreground">
                {words.wrong}{" "}
                <button
                  type="button"
                  data-slot="signup-form-edit"
                  className="min-h-6 cursor-(--glowyx-cursor-action,pointer) rounded-xs text-foreground underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
                  onClick={onEdit}
                >
                  {words.edit}
                </button>
              </p>
            )}
          </div>
        </>
      ),
    },
    ref,
  );
});

// Physical sides: text-right. The input reads from the left on every page, but stands at the page's start.

type Layout = "joined" | "row" | "stacked";

/** Under each other, in the order in which one goes through them. */
const oneColumn = "grid-cols-1 [grid-template-areas:'label'_'field'_'line'_'consent'_'button']";
const twoColumns =
  "@min-[22rem]:grid-cols-[minmax(10rem,1fr)_auto] @min-[22rem]:gap-x-2 @min-[22rem]:[grid-template-areas:'label_label'_'field_button'_'line_line'_'consent_consent']";

/**
 * One frame round both, where there is room: it lies under the button too, and its input ends where the
 * button begins. A browser without subgrid shows the two side by side.
 */
const joined = {
  body: "@min-[22rem]:supports-[grid-template-columns:subgrid]:gap-x-0",
  // static, or it would be drawn over the button.
  frame:
    "static [grid-area:field] @min-[22rem]:supports-[grid-template-columns:subgrid]:[grid-area:field/field/button/button] @min-[22rem]:supports-[grid-template-columns:subgrid]:grid @min-[22rem]:supports-[grid-template-columns:subgrid]:grid-cols-subgrid @min-[22rem]:supports-[grid-template-columns:subgrid]:rounded-[min(var(--signup-corner)_+_4px,var(--signup-corner)_*_2)] @min-[22rem]:supports-[grid-template-columns:subgrid]:ps-4 [--signup-corner:var(--glowyx-button-radius,var(--glowyx-radius-control,calc(var(--radius)*4)))]",
  button:
    "@min-[22rem]:supports-[grid-template-columns:subgrid]:m-1 @min-[22rem]:supports-[grid-template-columns:subgrid]:py-0.5 @min-[22rem]:supports-[grid-template-columns:subgrid]:focus-visible:ring-offset-1",
};
/** The frame's height less 4px above and below. */
const joinedHeights = {
  md: "@min-[22rem]:supports-[grid-template-columns:subgrid]:min-h-[calc(var(--glowyx-control-md,--spacing(10))_-_8px)]",
  lg: "@min-[22rem]:supports-[grid-template-columns:subgrid]:min-h-[calc(var(--glowyx-control-lg,--spacing(11))_-_8px)]",
};

export interface SignupFormOwnProps {
  /**
   * Sends the address. Return the promise of your request. It resolves with nothing when all is done,
   * with `{ confirm: true }` when a link in a mail has to be pressed first, or with `{ error }`. Without
   * it the browser posts the form to `action`.
   */
  onSubscribe?: SignupFormSubscribe | undefined;
  /** Runs with what `onSubscribe` threw. Without it, that goes to the console. */
  onError?: ((error: unknown) => void) | undefined;
  /** Names the field. Default `"Email address"`. */
  label?: ReactNode | undefined;
  /** Shows the label. Hidden, it is still read. Default `true` in the layout `"stacked"`, or else `false`. */
  labelVisible?: boolean | undefined;
  /**
   * One frame round field and button, the two side by side, or one under the other. The first two come
   * apart by themselves where the form is narrower than 22rem. Default `"joined"`.
   */
  layout?: Layout | undefined;
  /** The height of field and button: 40 or 44px. Default `"md"`. */
  size?: "md" | "lg" | undefined;
  /** Default `"Subscribe"`. */
  buttonLabel?: ReactNode | undefined;
  /** Shows what an address looks like. Default `"name@example.com"`. */
  placeholder?: string | undefined;
  /**
   * A sentence to agree to. It becomes a box that has to be ticked, and never is beforehand. Default
   * `false`: no box.
   */
  consent?: ReactNode | undefined;
  /** One sentence on what comes and how often, right under the field. */
  note?: ReactNode | undefined;
  /** The address of your privacy notice, for a link after the note. */
  privacyHref?: string | undefined;
  /** Puts a `SpamTrap` into the form. Your server judges `formData` with `readSpamTrap`. Default `false`. */
  trap?: boolean | undefined;
  /** The name under which the address is sent, for a service that asks for another. Default `"email"`. */
  fieldName?: string | undefined;
  /** The address to begin with, or what your server said to a form that was sent without a script. */
  defaultState?: SignupFormState | undefined;
  /** The other words, for another language. */
  labels?: Partial<SignupFormLabels> | undefined;
  /**
   * A control in place of the input, such as an `EmailField`. It has a frame of its own, so that
   * `"joined"` looks as `"row"` does.
   */
  children?: ReactNode | undefined;
}

export type SignupFormProps = SignupFormOwnProps &
  Omit<FormProps, keyof SignupFormOwnProps | "errors" | "onFormSubmit">;

/**
 * One field for an address and one button, for a newsletter. The answer takes the form's place. `ref`
 * and every other prop go to the `Form`.
 */
export const SignupForm = forwardRef<HTMLFormElement, SignupFormProps>(function SignupForm(
  {
    onSubscribe,
    onError,
    label = "Email address",
    layout = "joined",
    labelVisible = layout === "stacked",
    size = "md",
    buttonLabel = "Subscribe",
    placeholder = "name@example.com",
    consent = false,
    note,
    privacyHref,
    trap = false,
    fieldName = "email",
    defaultState,
    labels,
    children,
    action,
    onSubmitCapture,
    className,
    ...props
  },
  ref: ForwardedRef<HTMLFormElement>,
) {
  const words = { ...defaultLabels, ...labels };
  const isAwake = useHydrated();
  const signup = useSignupForm(onSubscribe, {
    defaultState,
    onError,
    failedMessage: words.failed,
  });
  const { status, email, error, errors } = signup;
  const isAnswered = status === "confirm" || status === "done";
  /** An answer that was in the page from the start takes no focus. */
  const [isSent, setIsSent] = useState(false);

  const field = useRef<HTMLDivElement>(null);
  // The one that people see: a list that completes has a second one.
  const input = () =>
    field.current?.querySelector<HTMLInputElement>("input:not([type=hidden],[aria-hidden=true])");

  const wantsField = useRef(false);
  useIsomorphicLayoutEffect(() => {
    if (isAnswered || !wantsField.current) return;
    wantsField.current = false;
    // Marked as a whole: the next letter begins a new address, an arrow key mends this one.
    input()?.focus();
    input()?.select();
  }, [isAnswered]);

  const isJoined = layout === "joined" && !children;
  const control = {
    type: "email",
    autoComplete: "email",
    // An address reads from left to right in every language, and stands at the page's start.
    dir: "ltr",
    placeholder,
    required: true,
    defaultValue: defaultState?.email,
  } as const;

  // Form holds back a field with a server's error until its text changes. "Too many tries, wait a minute"
  // isn't about the text, so a press lets go of what was said before.
  const [past, setPast] = useState(none);
  const formErrors = useMemo(() => {
    const refusal = errors === past ? undefined : errors.email;
    return refusal ? { [fieldName]: refusal } : none;
  }, [errors, past, fieldName]);

  return (
    <Form
      ref={ref}
      data-slot="signup-form"
      data-layout={layout}
      data-size={size}
      data-status={status}
      aria-label={
        props["aria-labelledby"] || typeof buttonLabel !== "string" ? undefined : buttonLabel
      }
      // Until the script is there, the browser says what is missing.
      noValidate={isAwake}
      action={action}
      // Without a script a form would put the address into that of the page. React sees to a function itself.
      method={typeof action === "function" ? undefined : "post"}
      errors={formErrors}
      onSubmitCapture={(event) => {
        onSubmitCapture?.(event);
        // At once: Form looks at its fields in this same event.
        if (errors !== past) flushSync(() => setPast(errors));
      }}
      onFormSubmit={
        onSubscribe &&
        ((values, details) => {
          setIsSent(true);
          const { [fieldName]: address, consent: agreed } = values;
          signup.submit(
            { email: address, ...(consent ? { consent: agreed === true } : {}) },
            details,
          );
        })
      }
      className={mergeClassName(
        "@container grid w-full min-w-0 gap-0 [contain-intrinsic-inline-size:min(16rem,75vw)]",
        className,
      )}
      {...props}
    >
      {trap && <SpamTrap />}
      <div
        data-slot="signup-form-body"
        className={cn(
          "group/signup col-start-1 row-start-1 grid min-w-0 content-start",
          oneColumn,
          layout !== "stacked" && twoColumns,
          isJoined && joined.body,
        )}
        // It keeps its place under the answer, so that nothing on the page moves, and what was typed stays.
        // Not by `visibility` alone, which the button's words would follow slowly.
        style={isAnswered ? { visibility: "hidden", opacity: 0 } : undefined}
      >
        <Field
          ref={field}
          name={fieldName}
          validate={(value) => {
            if (!String(value ?? "").trim()) return words.empty;
            return input()?.validity.typeMismatch ? words.invalid : null;
          }}
          className="contents"
        >
          <FieldLabel
            className={
              labelVisible ? "mb-(--glowyx-field-gap,--spacing(1.5)) [grid-area:label]" : "sr-only"
            }
          >
            {label}
          </FieldLabel>
          {isJoined ? (
            <InputGroup size={size} className={joined.frame}>
              <InputGroupInput {...control} className="w-full rtl:text-right" />
            </InputGroup>
          ) : (
            <div data-slot="signup-form-control" className="min-w-0 [grid-area:field]">
              {children ?? <Input {...control} size={size} className="rtl:text-right" />}
            </div>
          )}
          {/* One place for all that is said about the form. It is kept free, so that nothing moves. */}
          <div
            data-slot="signup-form-line"
            className="mt-(--glowyx-field-gap,--spacing(1.5)) grid min-h-5 min-w-0 grid-cols-[minmax(0,1fr)] [&>*]:col-start-1 [&>*]:row-start-1 [grid-area:line]"
          >
            {(note || privacyHref) && (
              <FieldDescription
                data-slot="signup-form-note"
                className="group-has-[[data-slot=field-error],[data-slot=signup-form-message][data-said]]/signup:invisible"
                render={
                  <SignupFormNote privacyHref={privacyHref} privacyLabel={words.privacy}>
                    {note}
                  </SignupFormNote>
                }
              />
            )}
            <p
              role="alert"
              data-slot="signup-form-message"
              // For the note above. With :empty in its class, Chrome would style the page anew at each letter.
              data-said={error && !errors.email ? "" : undefined}
              // At the top, so that it is of no height while it is empty: it lies over the link in the note.
              className="wrap-break-word self-start text-destructive text-sm group-has-data-[slot=field-error]/signup:invisible forced-colors:font-semibold"
            >
              {errors.email ? null : error}
            </p>
            <FieldError />
          </div>
        </Field>
        {consent && (
          <Field
            name="consent"
            validate={(value) => (value ? null : words.consent)}
            className="contents"
          >
            <FieldLabel
              className={cn(
                "mt-1 mb-1 items-start justify-self-start font-normal [grid-area:consent]",
                links,
              )}
            >
              <Checkbox required />
              <span data-slot="signup-form-consent" className="wrap-anywhere min-w-0">
                {consent}
              </span>
            </FieldLabel>
            {/* In the same line, after what is wrong with the address. */}
            <FieldError className="mt-(--glowyx-field-gap,--spacing(1.5)) group-has-[[data-slot=signup-form-line]>[data-slot=field-error]]/signup:invisible [grid-area:line]" />
          </Field>
        )}
        <StatusButton
          type="submit"
          size={size}
          status={status === "pending" ? "pending" : "idle"}
          className={cn(
            "mt-2 [grid-area:button]",
            layout !== "stacked" && "@min-[22rem]:mt-0",
            isJoined && [joined.button, joinedHeights[size]],
          )}
        >
          {buttonLabel}
        </StatusButton>
      </div>
      {isAnswered && (
        <SignupFormDone
          status={status}
          email={email}
          labels={words}
          focusOnMount={isSent}
          onEdit={() => {
            wantsField.current = true;
            signup.edit();
          }}
          className={cn("col-start-1 row-start-1", size === "lg" && "text-base")}
        />
      )}
    </Form>
  );
});
