"use client";

import { cn } from "cn";
import { CameraIcon } from "lucide-react";
import {
  Children,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  isValidElement,
  type PointerEvent,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useDraft } from "../../hooks/use-draft.js";
import { useFormSubmit } from "../../hooks/use-form-submit.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { countText } from "../../lib/count-text.js";
import { typeOf } from "../../lib/unwrap-element.js";
import { Alert } from "./alert.js";
import { Button } from "./button.js";
import { CharacterCount } from "./character-count.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import {
  FileUpload,
  FileUploadDropzone,
  FileUploadItem,
  FileUploadItemActions,
  FileUploadItemPreview,
  type FileUploadLabels,
  FileUploadList,
  FileUploadTrigger,
  type UploadFile,
} from "./file-upload.js";
import { Form, type FormProps } from "./form.js";
import { FieldMark } from "./form-layout.js";
import { Input } from "./input.js";
import { OpinionScale } from "./opinion-scale.js";
import { Rating } from "./rating.js";
import { Result, ResultDescription, ResultIcon, ResultTitle } from "./result.js";
import { StatusButton } from "./status-button.js";
import { Textarea } from "./textarea.js";

/** A review as `onSubmit` gets it. */
export interface ReviewFormValue {
  /** From 1 to 5, and 0 while there is none. */
  rating: number;
  title: string;
  text: string;
  /** The answers of the ReviewFormAspects, by their names. */
  aspects: Readonly<Record<string, number>>;
  photos: readonly File[];
}

/** What `onSubmit` answers: nothing when the review has arrived, or what is wrong. */
export interface ReviewFormAnswer {
  /** What is wrong with single fields: `rating`, `title`, `text`, `photos`, or the name of an aspect. */
  errors?: Record<string, string> | undefined;
  /** What is wrong with the whole. */
  message?: string | undefined;
}

export interface ReviewFormSubmitDetails {
  /** Is aborted when the form goes before the answer has come. */
  signal: AbortSignal;
  /** What fields of your own hold, by their names. */
  fields: Record<string, unknown>;
}

export interface ReviewFormLabels {
  /** The name of the form. Default "Review of Oak side table", or "Your review". */
  form: (product: string | undefined) => string;
  /** After the label of what may stay empty. Default "(optional)". */
  optional: string;
  /** For a review without stars. Default "Choose one to five stars." */
  noRating: string;
  /** For a text over its limit. Default "This is too long. Shorten it to send it." */
  tooLong: string;
  /** For one that is begun. Default "Write at least 20 characters, or leave it empty." */
  tooShort: (least: number) => string;
  /** Above a draft that has come back. Default "Your draft is back." */
  draft: string;
  /** The button beside it. Default "Start again". */
  restart: string;
  /** When no answer came. Default "Your review wasn't sent. Check your connection and try again. It is still here." */
  failed: string;
  /** With `layout="steps"`. Default "Question 2 of 4". */
  step: (step: number, count: number) => string;
  /** Default "Next". */
  next: string;
  /** Default "Back". */
  back: string;
  /** The title once it has arrived. Default "Thank you for your review". */
  sent: string;
  /** Below it, with `moderated`. Default "We read each review before it is shown." */
  waits: string;
}

const defaultLabels: ReviewFormLabels = {
  form: (product) => (product ? `Review of ${product}` : "Your review"),
  optional: "(optional)",
  noRating: "Choose one to five stars.",
  tooLong: "This is too long. Shorten it to send it.",
  tooShort: (least) => `Write at least ${least} characters, or leave it empty.`,
  draft: "Your draft is back.",
  restart: "Start again",
  failed: "Your review wasn't sent. Check your connection and try again. It is still here.",
  step: (step, count) => `Question ${step} of ${count}`,
  next: "Next",
  back: "Back",
  sent: "Thank you for your review",
  waits: "We read each review before it is shown.",
};

export type ReviewFormStatus = "idle" | "sending" | "sent" | "error";

export interface ReviewFormOwnProps {
  /**
   * Sends the review. Return the promise of your request. It resolves with nothing when the review has
   * arrived, or with `{ errors, message }`. When it rejects, the form says that nothing was sent.
   */
  onSubmit?:
    | ((
        review: ReviewFormValue,
        details: ReviewFormSubmitDetails,
        // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
      ) => Promise<ReviewFormAnswer | void>)
    | undefined;
  /** Runs with what `onSubmit` threw. Without it, that goes to the console. */
  onError?: ((error: unknown) => void) | undefined;
  /** What the review is about. It stands above the stars. */
  product?: { name: string; image?: string | undefined } | undefined;
  /** What it begins with, such as a review that is changed, and goes back to when the form is reset. */
  defaultValue?: Partial<Omit<ReviewFormValue, "photos">> | undefined;
  /** Runs at each change. */
  onValueChange?: ((value: ReviewFormValue) => void) | undefined;
  /**
   * Keeps what was begun in this browser under this name, such as `"review-1042"`, and has it back
   * after a reload. Photos are left out. Without it nothing is kept.
   */
  draftKey?: string | undefined;
  /** Where it stands, when you keep it yourself. */
  status?: ReviewFormStatus | undefined;
  /** What is wrong, with `status="error"`. */
  message?: string | undefined;
  /** Everything on one page, or one question at a time. Default `"form"`. */
  layout?: "form" | "steps" | undefined;
  /** Shows the other questions only once there are stars. Default `true`. */
  reveal?: boolean | undefined;
  /** The height of the fields and the size of the stars. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Says after sending that you read a review before it is shown. Default `false`. */
  moderated?: boolean | undefined;
  /** More in the answer, such as a link to the review. */
  thanks?: ReactNode | undefined;
  /** The level of the answer's title as a heading. Default `2`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** The words, for another language. */
  labels?: Partial<ReviewFormLabels> | undefined;
  /** The parts in their order. Default: ReviewFormRating, ReviewFormText and ReviewFormSubmit. */
  children?: ReactNode | undefined;
}

export type ReviewFormProps = ReviewFormOwnProps &
  Omit<FormProps, keyof ReviewFormOwnProps | "errors" | "onFormSubmit" | "action">;

type Held = Omit<ReviewFormValue, "photos"> & { files: readonly UploadFile[] };

interface Shared {
  held: Held;
  set: (patch: Partial<Held>) => void;
  /** Whether what comes after the stars is shown. */
  isOpen: boolean;
  size: "sm" | "md";
  isSending: boolean;
  /** What is wrong with the whole. */
  problem: string | null;
  words: ReviewFormLabels;
}

const ReviewContext = createContext<Shared | null>(null);

function useReview(part: string): Shared {
  const shared = useContext(ReviewContext);
  if (!shared) throw new Error(`Glowyx UI: ${part} must stand inside ReviewForm.`);
  return shared;
}

/** The children one by one, out of their fragments. */
const partsOf = (children: ReactNode): ReactNode[] =>
  Children.toArray(children).flatMap((child) =>
    isValidElement(child) && typeOf(child) === Fragment
      ? partsOf((child.props as { children?: ReactNode }).children)
      : [child],
  );

/** Whether a ReviewFormSubmit is among them, also inside a `div`. */
const hasSubmit = (children: ReactNode): boolean =>
  partsOf(children).some((child) => {
    if (!isValidElement(child)) return false;
    const type = typeOf(child);
    if (type === ReviewFormSubmit) return true;
    return (
      typeof type === "string" && hasSubmit((child.props as { children?: ReactNode }).children)
    );
  });

/** What was open comes softly, and only for those who like motion. */
const appears =
  "motion-safe:transition-opacity motion-safe:duration-200 motion-safe:starting:opacity-0";

/**
 * Asks for stars, and for words and pictures from those who like to say more. What was begun stays
 * in this browser with a `draftKey`, and a sending that fails takes nothing away.
 */
export const ReviewForm = forwardRef<HTMLFormElement, ReviewFormProps>(function ReviewForm(
  {
    onSubmit,
    onError,
    product,
    defaultValue,
    onValueChange,
    draftKey,
    status: givenStatus,
    message: givenMessage,
    layout = "form",
    reveal = true,
    size = "md",
    moderated = false,
    thanks,
    headingLevel = 2,
    labels,
    onReset,
    className,
    children,
    ...props
  },
  forwardedRef,
) {
  const words = { ...defaultLabels, ...labels };
  const first: Held = { rating: 0, title: "", text: "", aspects: {}, ...defaultValue, files: [] };
  const [held, setHeld] = useState(first);
  // Two fields may report before React renders once.
  const latest = useRef(held);
  const put = (next: Held) => {
    latest.current = next;
    setHeld(next);
    onValueChange?.(reviewOf(next));
  };
  const set = useStableCallback((patch: Partial<Held>) => put({ ...latest.current, ...patch }));

  const draft = useDraft({
    key: draftKey,
    values: { rating: held.rating, title: held.title, text: held.text, aspects: held.aspects },
    wait: 500,
  });
  const [isBack, setIsBack] = useState(false);
  const isDrafted = draft.found !== null;
  // It is their own text in their own browser, so nobody has to be asked.
  const takeDraft = useStableCallback(() => {
    const kept = draft.restore();
    // Stars that were pressed before it was read are newer.
    const { rating } = latest.current;
    put({ ...latest.current, ...kept, ...(rating !== first.rating && { rating }) });
    setIsBack(true);
  });
  useEffect(() => {
    if (isDrafted) takeDraft();
  }, [isDrafted, takeDraft]);

  const [isSent, setIsSent] = useState(false);
  const form = useFormSubmit(
    async (fields: Record<string, unknown>, { signal }: { signal: AbortSignal }) => {
      const answer = await onSubmit?.(reviewOf(latest.current), { signal, fields });
      const isWrong = answer && (answer.message || Object.keys(answer.errors ?? {}).length > 0);
      return isWrong ? ({ ok: false, ...answer } as const) : undefined;
    },
    {
      onError,
      offlineMessage: words.failed,
      onDone() {
        draft.clear();
        setIsSent(true);
      },
    },
  );
  const own = form.pending ? "sending" : form.done ? "sent" : form.message ? "error" : "idle";
  const status = givenStatus ?? own;
  const problem = status === "error" ? (givenMessage ?? form.message ?? words.failed) : null;

  const root = useRef<HTMLFormElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  // The answer is much lower than the form was, whose beginning may be above the window.
  useEffect(() => {
    if (isSent) root.current?.scrollIntoView?.({ block: "nearest" });
  }, [isSent]);

  const given = partsOf(children);
  const parts =
    given.length > 0 ? given : [<ReviewFormRating key="stars" />, <ReviewFormText key="words" />];
  const isStepped = layout === "steps";
  const isLastPart = (part: ReactNode) => isValidElement(part) && typeOf(part) === ReviewFormSubmit;
  const questions = isStepped ? parts.filter((part) => !isLastPart(part)) : [];
  const [asked, setAsked] = useState(0);
  const at = Math.min(asked, Math.max(0, questions.length - 1));
  const isLast = !isStepped || at >= questions.length - 1;
  const question = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  useIsomorphicLayoutEffect(() => {
    // To the question and not into its field, which would bring up a phone's keyboard.
    if (moved.current) question.current?.focus();
    moved.current = false;
  }, [at]);
  const go = (to: number) => {
    moved.current = true;
    setAsked(to);
  };

  const startAgain = () => {
    draft.clear();
    put(first);
    setIsBack(false);
    setAsked(0);
    root.current?.querySelector<HTMLElement>("[role=radio]")?.focus();
  };

  const Heading = `h${headingLevel}` as "h2";
  return (
    <ReviewContext.Provider
      value={{
        held,
        set,
        isOpen: isStepped || !reveal || held.rating > 0,
        size,
        isSending: status === "sending",
        problem,
        words,
      }}
    >
      <Form
        ref={ref}
        data-slot="review-form"
        data-status={status}
        data-layout={layout}
        data-size={size}
        aria-label={props["aria-labelledby"] ? undefined : words.form(product?.name)}
        // The words here say more than the browser's own.
        noValidate
        errors={form.errors}
        onFormSubmit={(fields) => {
          if (isLast) form.submit(fields);
          else go(at + 1);
        }}
        onReset={(event) => {
          onReset?.(event);
          if (event.target !== event.currentTarget || form.pending) return;
          put(first);
          setIsBack(false);
          setAsked(0);
          form.reset();
        }}
        className={cn(
          "@container w-full min-w-0 text-foreground text-sm",
          size === "sm" && "gap-4",
          className,
        )}
        {...props}
      >
        {status === "sent" ? (
          <Result
            size="md"
            // The title says it already.
            statusLabel={null}
            focusOnMount={isSent}
            className={cn("mx-0 max-w-none items-start text-start", appears)}
          >
            <ResultIcon />
            <ResultTitle render={<Heading />} className="mt-4 px-0">
              {words.sent}
            </ResultTitle>
            {moderated && <ResultDescription>{words.waits}</ResultDescription>}
            {thanks != null && (
              <div data-slot="review-form-thanks" className="mt-4 w-full min-w-0">
                {thanks}
              </div>
            )}
          </Result>
        ) : (
          <>
            {product && (
              <div data-slot="review-form-product" className="flex min-w-0 items-center gap-3">
                {product.image && (
                  <img
                    data-slot="review-form-picture"
                    src={product.image}
                    alt=""
                    className="size-12 shrink-0 rounded-md border border-border object-cover"
                  />
                )}
                <span
                  data-slot="review-form-name"
                  className="min-w-0 font-medium text-base/6 wrap-anywhere"
                >
                  {product.name}
                </span>
              </div>
            )}
            {isBack && (
              <p
                data-slot="review-form-draft"
                role="status"
                className="m-0 flex flex-wrap items-center gap-x-2 text-muted-foreground"
              >
                {words.draft}{" "}
                <Button
                  variant="link"
                  size="sm"
                  className="h-6 px-0 text-foreground underline"
                  disabled={status === "sending"}
                  onClick={startAgain}
                >
                  {words.restart}
                </Button>
              </p>
            )}
            {isStepped ? (
              <>
                {/* biome-ignore lint/a11y/useSemanticElements: a fieldset has a look and a least width of its own */}
                <div
                  ref={question}
                  key={at}
                  role="group"
                  aria-label={words.step(at + 1, questions.length)}
                  tabIndex={-1}
                  data-slot="review-form-step"
                  className={cn("flex min-w-0 flex-col gap-3 outline-none", appears)}
                >
                  <span
                    aria-hidden="true"
                    data-slot="review-form-place"
                    className="text-muted-foreground text-xs"
                  >
                    {words.step(at + 1, questions.length)}
                  </span>
                  {questions[at]}
                </div>
                {isLast ? (
                  (parts.find(isLastPart) ?? <ReviewFormSubmit />)
                ) : (
                  <Button type="submit" size={size} className="w-full @md:w-auto @md:self-start">
                    {words.next}
                  </Button>
                )}
                {at > 0 && (
                  <Button
                    variant="ghost"
                    size={size}
                    className="-mt-3 w-full @md:w-auto @md:self-start"
                    disabled={status === "sending"}
                    onClick={() => go(at - 1)}
                  >
                    {words.back}
                  </Button>
                )}
              </>
            ) : (
              <>
                {parts}
                {!hasSubmit(parts) && <ReviewFormSubmit />}
              </>
            )}
          </>
        )}
      </Form>
    </ReviewContext.Provider>
  );
});

const reviewOf = ({ files, ...rest }: Held): ReviewFormValue => ({
  ...rest,
  title: rest.title.trim(),
  text: rest.text.trim(),
  photos: files.flatMap(({ file }) => (file ? [file] : [])),
});

type FieldPartProps<Own> = Own & Omit<PartProps<"div">, keyof Own | "children">;

const scores = ["Poor", "Fair", "Good", "Very good", "Great"];

export interface ReviewFormRatingOwnProps {
  /** The question. Default "Your rating". */
  label?: ReactNode | undefined;
  /** The word for each score, from one star on. Default "Poor", "Fair", "Good", "Very good" and "Great". */
  scores?: readonly string[] | undefined;
  /** What a screen reader reads for a star. Default "4 stars, Very good". */
  scoreLabel?: ((stars: number, score: string | undefined) => string) | undefined;
}

export type ReviewFormRatingProps = FieldPartProps<ReviewFormRatingOwnProps>;

const nameOfScore = (stars: number, score: string | undefined) =>
  [`${stars} ${stars === 1 ? "star" : "stars"}`, score].filter(Boolean).join(", ");

/** The stars, and the word for them. There are as many as there are words. */
export const ReviewFormRating = forwardRef<HTMLDivElement, ReviewFormRatingProps>(
  function ReviewFormRating(
    {
      label = "Your rating",
      scores: given = scores,
      scoreLabel = nameOfScore,
      className,
      ...props
    },
    ref,
  ) {
    const { held, set, size, isSending, words } = useReview("ReviewFormRating");
    const [over, setOver] = useState<number | null>(null);
    const look = (event: PointerEvent<HTMLElement>) => {
      const star = (event.target as Element).closest<HTMLElement>("[data-rating]");
      if (event.pointerType !== "touch" && star) setOver(Number(star.dataset.rating));
    };
    return (
      <Field
        {...props}
        ref={ref}
        name="rating"
        validate={(value) => (Number(value) > 0 ? null : words.noRating)}
        className={cn("gap-2", className)}
      >
        <FieldLabel>{label}</FieldLabel>
        <div
          data-slot="review-form-stars"
          className="flex flex-wrap items-center gap-x-3"
          onPointerOver={look}
          onPointerLeave={() => setOver(null)}
        >
          <Rating
            size={size === "sm" ? "md" : "lg"}
            max={given.length}
            // A second press would take the stars away from everybody who presses twice.
            clearable={false}
            value={held.rating}
            onValueChange={(rating) => set({ rating })}
            labels={(stars) => scoreLabel(stars, given[stars - 1])}
            readOnly={isSending}
          />
          <span
            aria-hidden="true"
            data-slot="review-form-score"
            // Its place is there from the start, beside the stars or below them.
            className="min-h-lh min-w-20 font-medium text-muted-foreground"
          >
            {given[(over ?? held.rating) - 1]}
          </span>
        </div>
        <FieldError />
      </Field>
    );
  },
);

export interface ReviewFormAspectOwnProps {
  /** The key of the answer in `aspects`. */
  name: string;
  /** What is judged, such as "Size". */
  label: ReactNode;
  /** What the first step means, such as "Too small". */
  low?: string | undefined;
  /** What the last one means, such as "Too large". */
  high?: string | undefined;
  /** How many steps there are. Default `5`. */
  steps?: number | undefined;
  /** Whether the review needs it. Default `false`. */
  required?: boolean | undefined;
  /** What to say then. Default "Choose an answer." */
  requiredMessage?: string | undefined;
}

export type ReviewFormAspectProps = FieldPartProps<ReviewFormAspectOwnProps>;

/** A scale between two words, for the fit, the comfort or the quality. */
export const ReviewFormAspect = forwardRef<HTMLDivElement, ReviewFormAspectProps>(
  function ReviewFormAspect(
    {
      name,
      label,
      low,
      high,
      steps = 5,
      required = false,
      requiredMessage = "Choose an answer.",
      className,
      ...props
    },
    ref,
  ) {
    const { held, set, isOpen, size, isSending, words } = useReview("ReviewFormAspect");
    if (!isOpen) return null;
    const answer = held.aspects[name];
    return (
      <Field
        {...props}
        ref={ref}
        name={name}
        validate={(value) => (required && !value ? requiredMessage : null)}
        className={cn("gap-2", appears, className)}
      >
        <FieldLabel>
          <span data-slot="review-form-label" className="min-w-0 wrap-anywhere">
            {label}
            {!required && (
              <>
                {" "}
                <FieldMark label={words.optional} className="ms-0" />
              </>
            )}
          </span>
        </FieldLabel>
        <OpinionScale
          min={1}
          max={steps}
          startLabel={low}
          endLabel={high}
          size={size}
          clearable={!required}
          readOnly={isSending}
          value={answer ?? null}
          onValueChange={(next) => {
            const aspects = { ...held.aspects };
            if (typeof next === "number") aspects[name] = next;
            else delete aspects[name];
            set({ aspects });
          }}
        />
        <FieldError />
      </Field>
    );
  },
);

export interface ReviewFormTextOwnProps {
  /** Default "Your review". */
  label?: ReactNode | undefined;
  /** Short questions above the field that help to begin, such as "How does it fit?" */
  prompts?: readonly string[] | undefined;
  /** Asks for a headline too, in a field above. Default `false`. */
  withTitle?: boolean | undefined;
  /** The label of that field. Default "Headline". */
  titleLabel?: ReactNode | undefined;
  /** The fewest characters of a text that is begun. An empty one is right. Default `0`. */
  minLength?: number | undefined;
  /** The most characters, counted as people see them. Longer ones can be typed, and aren't sent. Default `2000`. */
  maxLength?: number | undefined;
  /** What the empty field shows. A question belongs into `prompts`, which stay. */
  placeholder?: string | undefined;
}

export type ReviewFormTextProps = FieldPartProps<ReviewFormTextOwnProps>;

/** The words, with a headline if you like. Both may stay empty. */
export const ReviewFormText = forwardRef<HTMLDivElement, ReviewFormTextProps>(
  function ReviewFormText(
    {
      label = "Your review",
      prompts = [],
      withTitle = false,
      titleLabel = "Headline",
      minLength = 0,
      maxLength = 2000,
      placeholder,
      ...props
    },
    ref,
  ) {
    const { held, set, isOpen, size, isSending, words } = useReview("ReviewFormText");
    const promptsId = useId();
    const area = useRef<HTMLTextAreaElement>(null);
    // What somebody typed before React was there stands in the page, and React doesn't know of it.
    useIsomorphicLayoutEffect(() => {
      const typed = area.current?.value;
      if (typed && typed !== held.text) set({ text: typed });
    }, []);

    const optional = (
      <>
        {" "}
        <FieldMark label={words.optional} className="ms-0" />
      </>
    );
    const root = usePart(
      "div",
      "review-form-text",
      cn("flex min-w-0 flex-col gap-4", appears),
      {
        ...props,
        children: (
          <>
            {withTitle && (
              <Field name="title">
                <FieldLabel>
                  <span data-slot="review-form-label">
                    {titleLabel}
                    {optional}
                  </span>
                </FieldLabel>
                <Input
                  size={size}
                  maxLength={150}
                  value={held.title}
                  readOnly={isSending}
                  onValueChange={(title) => set({ title })}
                />
                <FieldError />
              </Field>
            )}
            <Field
              name="text"
              validate={(value) => {
                const length = countText(String(value ?? "").trim());
                if (length > maxLength) return words.tooLong;
                return length > 0 && length < minLength ? words.tooShort(minLength) : null;
              }}
            >
              <FieldLabel>
                <span data-slot="review-form-label">
                  {label}
                  {optional}
                </span>
              </FieldLabel>
              {prompts.length > 0 && (
                <ul
                  id={promptsId}
                  data-slot="review-form-prompts"
                  // Safari takes a list without bullets for no list.
                  // biome-ignore lint/a11y/noRedundantRoles: see above
                  role="list"
                  className="m-0 flex list-none flex-wrap gap-1.5 p-0"
                >
                  {prompts.map((prompt) => (
                    <li
                      key={prompt}
                      data-slot="review-form-prompt"
                      className="min-w-0 rounded-xl bg-muted px-2.5 py-0.5 text-[0.8125rem]/5 text-muted-foreground wrap-anywhere forced-colors:border"
                    >
                      {prompt}
                    </li>
                  ))}
                </ul>
              )}
              <Textarea
                ref={area}
                autoGrow
                rows={4}
                value={held.text}
                readOnly={isSending}
                placeholder={placeholder}
                aria-describedby={prompts.length > 0 ? promptsId : undefined}
                onValueChange={(text) => set({ text })}
                className={cn("max-h-[60svh] min-h-28", size === "sm" && "text-[0.8125rem]")}
              />
              {minLength > 0 && <FieldDescription>{words.tooShort(minLength)}</FieldDescription>}
              {/* It takes no room until it has something to say. */}
              <CharacterCount max={maxLength} threshold={0.8} className="not-data-near:sr-only" />
              <FieldError />
            </Field>
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
    return isOpen ? root : null;
  },
);

export interface ReviewFormPhotosOwnProps {
  /** Default "Photos". */
  label?: ReactNode | undefined;
  /** The most there may be. Default `5`. */
  max?: number | undefined;
  /** What is taken, as an input's `accept` has it. Default `"image/*"`. */
  accept?: string | undefined;
  /** The most bytes that one may have. Default `10_000_000`, which is 10 MB. */
  maxSize?: number | undefined;
  /** The words of the picker and of what it refuses. See File Upload. */
  uploadLabels?: Partial<FileUploadLabels> | undefined;
}

export type ReviewFormPhotosProps = FieldPartProps<ReviewFormPhotosOwnProps>;

/** Pictures, chosen or dropped anywhere on the row. They are sent as files with the review. */
export const ReviewFormPhotos = forwardRef<HTMLDivElement, ReviewFormPhotosProps>(
  function ReviewFormPhotos(
    {
      label = "Photos",
      max = 5,
      accept = "image/*",
      maxSize = 10_000_000,
      uploadLabels,
      className,
      ...props
    },
    ref,
  ) {
    const { held, set, isOpen, isSending, words } = useReview("ReviewFormPhotos");
    if (!isOpen) return null;
    return (
      <Field {...props} ref={ref} name="photos" className={cn("gap-2", appears, className)}>
        <FieldLabel>
          <span data-slot="review-form-label">
            {label} <FieldMark label={words.optional} className="ms-0" />
          </span>
        </FieldLabel>
        <FileUpload
          size="sm"
          multiple
          accept={accept}
          maxFiles={max}
          maxSize={maxSize}
          disabled={isSending}
          value={held.files}
          onValueChange={(files) => set({ files })}
          labels={{ choose: () => "Add photos", list: "Photos", ...uploadLabels }}
        >
          <FileUploadDropzone
            variant="compact"
            className="-mx-px cursor-auto items-start gap-2 border-transparent bg-transparent p-0 hover:bg-transparent"
          >
            <FileUploadList className="contents">
              {(file) => (
                <FileUploadItem
                  file={file}
                  className="size-18 shrink-0 justify-center overflow-hidden p-0"
                >
                  <FileUploadItemPreview className="size-full rounded-none border-0" />
                  <span data-slot="review-form-photo" className="sr-only">
                    {file.name}
                  </span>
                  <FileUploadItemActions className="absolute end-0.5 top-0.5 rounded-full bg-background/85" />
                </FileUploadItem>
              )}
            </FileUploadList>
            {held.files.length < max && (
              <FileUploadTrigger className="h-18 min-w-18 flex-col gap-1 rounded-lg border-dashed px-2 text-xs">
                <CameraIcon />
                {uploadLabels?.choose?.(true) ?? "Add photos"}
              </FileUploadTrigger>
            )}
          </FileUploadDropzone>
        </FileUpload>
        <FieldError />
      </Field>
    );
  },
);

export interface ReviewFormSubmitOwnProps {
  /** Beside the button, such as what you do with a review. */
  note?: ReactNode | undefined;
  /** The words of the button. Default "Send review". */
  children?: ReactNode | undefined;
}

export type ReviewFormSubmitProps = ReviewFormSubmitOwnProps &
  Omit<PartProps<"div">, keyof ReviewFormSubmitOwnProps>;

/** The button, and above it what went wrong. */
export const ReviewFormSubmit = forwardRef<HTMLDivElement, ReviewFormSubmitProps>(
  function ReviewFormSubmit({ note, children = "Send review", ...props }, ref) {
    const { size, isSending, problem } = useReview("ReviewFormSubmit");
    return usePart(
      "div",
      "review-form-submit",
      "flex min-w-0 flex-col gap-4",
      {
        ...props,
        children: (
          <>
            {problem && (
              <Alert variant="error" appearance="soft" size="sm">
                {problem}
              </Alert>
            )}
            <div
              data-slot="review-form-actions"
              className="flex min-w-0 flex-col gap-x-4 gap-y-3 @md:flex-row @md:items-center"
            >
              <StatusButton
                type="submit"
                size={size}
                status={isSending ? "pending" : "idle"}
                className="w-full @md:w-auto"
              >
                {children}
              </StatusButton>
              {note != null && (
                <p
                  data-slot="review-form-note"
                  className="m-0 min-w-0 flex-1 text-pretty text-muted-foreground text-xs/5 wrap-anywhere"
                >
                  {note}
                </p>
              )}
            </div>
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
  },
);
