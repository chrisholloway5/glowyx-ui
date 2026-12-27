"use client";

import { cn } from "cn";
import {
  CheckIcon,
  ChevronRightIcon,
  CircleAlertIcon,
  CornerDownRightIcon,
  LoaderCircleIcon,
} from "lucide-react";
import {
  Children,
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import { countText } from "../../lib/count-text.js";
import { linkTo } from "../../lib/script-address.js";
import { isSubmitKey } from "../../lib/submit-key.js";
import { epochOf, type InstantLike } from "../../lib/time-zone.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { Button } from "./button.js";
import { CharacterCount } from "./character-count.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import { RelativeTime } from "./relative-time.js";
import { Textarea } from "./textarea.js";

type Size = "sm" | "md" | "lg";
type Order = "oldest" | "newest";

export interface CommentAuthor {
  name: string;
  /** The address of their picture. Without one, their initials are drawn. */
  src?: string | undefined;
  /** The address of their page. */
  href?: string | undefined;
}

/** `pending` and `failed` are on the way or didn't arrive, `removed` keeps only the place. */
export type CommentState = "default" | "pending" | "failed" | "removed" | "resolved";

/** The words that comments write themselves. */
export interface CommentLabels {
  /** The button that opens the box for an answer. Default `"Reply"`. */
  reply: string;
  /** Its whole name, and the name of the box. Default `"Reply to Ana Silva"`. */
  replyTo: (name: string) => string;
  /** Whom an answer is for, where the thread goes no deeper. Default `"Replying to Ana Silva"`. */
  replyingTo: (name: string) => string;
  /** The button that folds the replies. Default `"4 replies"`. */
  replies: (count: number) => string;
  /** Default `"Edited"`. */
  edited: string;
  /** Default `"Resolved"`. */
  resolved: string;
  /** Default `"Comment removed"`. */
  removed: string;
  /** In place of the time while it is sent. Default `"Sending"`. */
  sending: string;
  /** In place of the time when it wasn't. Default `"Not sent"`. */
  notSent: string;
  /** Default `"Retry"`. */
  retry: string;
  /** Default `"Delete"`. */
  delete: string;
  /** The name of the box, and what stands in it while it is empty. Default `"Write a comment"`. */
  write: string;
  /** Default `"Comment"`. */
  submit: string;
  /** Default `"Cancel"`. */
  cancel: string;
  /** When there is nothing to send. Default `"Write something first."`. */
  empty: string;
  /** When there is too much. Default `"That is 12 characters too many."`. */
  tooLong: (over: number) => string;
  /** How many more there may be, for screen readers. Default `"12 characters left"`. */
  left: (left: number) => string;
  /** How many there may be, for screen readers. Default `"Up to 200 characters"`. */
  limit: (max: number) => string;
  /** Said to screen readers. Default `"Comment sent"`. */
  sent: string;
  /** Said to screen readers, and shown under a box whose words are still in it. Default `"The comment wasn't sent. Try again."`. */
  failed: string;
}

const defaultLabels: CommentLabels = {
  reply: "Reply",
  replyTo: (name) => `Reply to ${name}`,
  replyingTo: (name) => `Replying to ${name}`,
  replies: (count) => (count === 1 ? "1 reply" : `${count} replies`),
  edited: "Edited",
  resolved: "Resolved",
  removed: "Comment removed",
  sending: "Sending",
  notSent: "Not sent",
  retry: "Retry",
  delete: "Delete",
  write: "Write a comment",
  submit: "Comment",
  cancel: "Cancel",
  empty: "Write something first.",
  tooLong: (over) => `That is ${over} ${over === 1 ? "character" : "characters"} too many.`,
  left: (left) => `${left} ${left === 1 ? "character" : "characters"} left`,
  limit: (max) => `Up to ${max} ${max === 1 ? "character" : "characters"}`,
  sent: "Comment sent",
  failed: "The comment wasn't sent. Try again.",
};

/** What a CommentThread settles for all that is in it. */
interface Thread {
  size: Size;
  surface: "plain" | "bubble" | "card";
  lines: "threads" | "none";
  order: Order;
  labels: CommentLabels;
  user: CommentAuthor | undefined;
}
const ThreadContext = createContext<Thread>({
  size: "md",
  surface: "plain",
  lines: "threads",
  order: "oldest",
  labels: defaultLabels,
  user: undefined,
});

/** The replies that a comment holds, as its line and its form need to know them. */
interface Branch {
  open: boolean;
  empty: boolean;
  setOpen: (open: boolean) => void;
}

/** What the parts know of the comment they stand in. */
interface Around extends CommentHeaderOwnProps {
  nameId?: string | undefined;
  timeId?: string | undefined;
  setBranch?: ((branch: Branch | null) => void) | undefined;
}
const AroundContext = createContext<Around>({});

/** Opens every fold around, from the outside in. */
const RevealContext = createContext<() => void>(() => {});
/** Whether it is an answer: then its picture is a size smaller, which a phone is glad of. */
const NestedContext = createContext(false);

function useThread(own: {
  size?: Size | undefined;
  labels?: Partial<CommentLabels> | undefined;
}): Thread {
  const thread = useContext(ThreadContext);
  const { size = thread.size, labels } = own;
  // The same one while nothing changes, or each letter of an answer would draw all replies again.
  return useMemo(
    () => ({ ...thread, size, labels: labels ? { ...thread.labels, ...labels } : thread.labels }),
    [thread, size, labels],
  );
}

const textSizes: Record<Size, string> = {
  sm: "text-[0.8125rem]/5",
  md: "text-sm/5.5",
  lg: "text-base/6",
};
const smallSizes: Record<Size, string> = { sm: "text-xs/5", md: "text-xs/5.5", lg: "text-sm/6" };

const linkClasses =
  "rounded-sm underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";

export interface CommentHeaderOwnProps {
  /** Who wrote it. Default: that of the comment around it, as for all of these. */
  author?: CommentAuthor | undefined;
  /** When it was written: an ISO text with its zone, milliseconds or a Date. */
  time?: InstantLike | null | undefined;
  /** Where a press on the time leads: the comment's own address. */
  timeHref?: string | undefined;
  /** Says that it was changed. Default `false`. */
  edited?: boolean | undefined;
  /** What stands behind the name, such as a Badge that says Author. */
  badge?: ReactNode | undefined;
  /** The name of the one it answers, where the thread goes no deeper. */
  replyTo?: string | undefined;
  /** How far it is. Default `"default"`. */
  state?: CommentState | undefined;
}

export type CommentHeaderProps = CommentHeaderOwnProps &
  Omit<PartProps<"div">, keyof CommentHeaderOwnProps>;

/** Who wrote a comment, and when. Comment draws it by itself. */
export const CommentHeader = forwardRef<HTMLElement, CommentHeaderProps>(function CommentHeader(
  { author, time, timeHref, edited, badge, replyTo, state, children, ...props },
  ref,
) {
  const around = useContext(AroundContext);
  const { size, labels } = useContext(ThreadContext);
  const who = author ?? around.author;
  const when = time === undefined ? around.time : time;
  const href = timeHref ?? around.timeHref;
  const how = state ?? around.state ?? "default";
  const whom = replyTo ?? around.replyTo;
  const small = cn("text-muted-foreground", smallSizes[size]);
  const moment = when != null && <RelativeTime id={around.timeId} value={when} />;
  return usePart(
    "div",
    "comment-header",
    "flex min-w-0 flex-wrap items-baseline gap-x-2",
    {
      ...props,
      children: (
        <>
          {who && (
            <span
              id={around.nameId}
              data-slot="comment-author"
              className="min-w-0 wrap-anywhere font-medium"
            >
              {who.href ? (
                <a {...linkTo(who.href)} data-slot="comment-author-link" className={linkClasses}>
                  {who.name}
                </a>
              ) : (
                who.name
              )}
            </span>
          )}
          {badge ?? around.badge}
          {how === "pending" ? (
            <span
              data-slot="comment-state"
              className={cn("inline-flex items-center gap-1 self-center", small)}
            >
              <LoaderCircleIcon
                aria-hidden="true"
                data-slot="comment-state-icon"
                className="size-3 animate-spin motion-reduce:animate-none"
              />
              {labels.sending}
            </span>
          ) : how === "failed" ? (
            <span
              data-slot="comment-state"
              className={cn(
                "inline-flex items-center gap-1 self-center text-destructive",
                smallSizes[size],
              )}
            >
              <CircleAlertIcon
                aria-hidden="true"
                data-slot="comment-state-icon"
                className="size-3"
              />
              {labels.notSent}
            </span>
          ) : (
            moment && (
              <span data-slot="comment-time" className={small}>
                {href ? (
                  <a
                    {...linkTo(href)}
                    data-slot="comment-time-link"
                    className={cn(linkClasses, "hover:text-foreground")}
                  >
                    {moment}
                  </a>
                ) : (
                  moment
                )}
              </span>
            )
          )}
          {(edited ?? around.edited) && (
            <span data-slot="comment-edited" className={small}>
              {labels.edited}
            </span>
          )}
          {how === "resolved" && (
            <span
              data-slot="comment-state"
              className={cn(
                "inline-flex items-center gap-1 self-center text-success",
                smallSizes[size],
              )}
            >
              <CheckIcon aria-hidden="true" data-slot="comment-state-icon" className="size-3.5" />
              {labels.resolved}
            </span>
          )}
          {whom !== undefined && (
            <span
              data-slot="comment-reply-to"
              className={cn("inline-flex min-w-0 basis-full items-center gap-1", small)}
            >
              <CornerDownRightIcon
                aria-hidden="true"
                data-slot="comment-reply-to-icon"
                className="size-3 shrink-0 rtl:-scale-x-100"
              />
              <span data-slot="comment-reply-to-label" className="min-w-0 wrap-anywhere">
                {labels.replyingTo(whom)}
              </span>
            </span>
          )}
          {children}
        </>
      ),
    },
    ref,
  );
});

export type CommentBodyProps = PartProps<"div">;

/** The words of a comment. Text keeps its line breaks, and stays text: no HTML is made of it. */
export const CommentBody = forwardRef<HTMLElement, CommentBodyProps>(
  function CommentBody(props, ref) {
    return usePart(
      "div",
      "comment-body",
      "min-w-0 wrap-anywhere whitespace-pre-wrap [unicode-bidi:plaintext]",
      props,
      ref,
    );
  },
);

export type CommentActionsProps = PartProps<"div">;

/** The row of buttons under a comment. Name each with whose comment it is about: "Edit, Ana Silva". */
export const CommentActions = forwardRef<HTMLElement, CommentActionsProps>(
  function CommentActions(props, ref) {
    return usePart(
      "div",
      "comment-actions",
      // The words of a first ghost button stand below those of the comment.
      "mt-1 flex min-w-0 flex-wrap items-center gap-1 text-muted-foreground [&>[data-variant=ghost]:first-child]:-ms-3.5 print:hidden",
      props,
      ref,
    );
  },
);

// ---- Sending.

type Send = (text: string) => unknown;

/** What was sent, and either is on its way or didn't arrive. */
interface Sent {
  key: number;
  text: string;
  state: "pending" | "failed";
}

const isPromise = (value: unknown): value is Promise<unknown> =>
  typeof (value as Promise<unknown> | undefined)?.then === "function";

/** Sends words, and holds on to them until they have arrived: nobody may lose what they wrote. */
function useOutbox(send: Send | undefined, labels: CommentLabels) {
  const [items, setItems] = useState<readonly Sent[]>([]);
  /** Whether words are on their way that are still in the box. Here, since the box may be closed. */
  const [waiting, setWaiting] = useState(false);
  const count = useRef(0);
  const { announce, region } = useAnnounce({ delay: 100 });

  /** `wait` keeps the words out of the list, for a box that keeps them itself. */
  const post = useStableCallback((text: string, wait = false, again?: number) => {
    count.current += again === undefined ? 1 : 0;
    const key = again ?? count.current;
    const drop = () => setItems((now) => now.filter((item) => item.key !== key));
    const put = (state: Sent["state"]) =>
      setItems((now) =>
        now.some((item) => item.key === key)
          ? now.map((item) => (item.key === key ? { ...item, state } : item))
          : [...now, { key, text, state }],
      );
    const fail = () => {
      setWaiting(false);
      if (!wait) put("failed");
      announce(labels.failed);
      return false;
    };
    let answer: unknown;
    try {
      answer = send?.(text);
    } catch {
      return fail();
    }
    if (!isPromise(answer)) {
      drop();
      announce(labels.sent);
      return true;
    }
    if (wait) setWaiting(true);
    else put("pending");
    return answer.then(() => {
      setWaiting(false);
      drop();
      announce(labels.sent);
      return true;
    }, fail);
  });
  const remove = useCallback(
    (key: number) => setItems((now) => now.filter((item) => item.key !== key)),
    [],
  );
  return { items, waiting, post, remove, announce, region };
}

type Outbox = ReturnType<typeof useOutbox>;

/** The comments on their way, drawn as they will be. */
function OnTheirWay({
  outbox,
  author,
  onLeave,
}: {
  outbox: Outbox;
  author: CommentAuthor;
  /** Called when the button that has the focus goes. */
  onLeave: () => void;
}) {
  if (outbox.items.length === 0) return null;
  return (
    <ol data-slot="comment-outbox" className="m-0 flex list-none flex-col gap-4 p-0">
      {outbox.items.map(({ key, text, state }) => (
        <li key={key}>
          <Comment
            author={author}
            state={state}
            onRetry={() => {
              onLeave();
              void outbox.post(text, false, key);
            }}
            onDelete={() => {
              onLeave();
              outbox.remove(key);
            }}
          >
            {text}
          </Comment>
        </li>
      ))}
    </ol>
  );
}

// ---- The box.

export interface CommentFormOwnProps {
  /**
   * Sends the words. When it returns a promise, they are shown as on their way until it settles, and with
   * Retry and Delete when it fails.
   */
  onSubmit: (text: string) => void | Promise<void>;
  /**
   * Who writes. Then the box is empty again at once, and what was sent stands beside it as a comment until
   * it has arrived. Without it, as when a comment is changed, the words stay in the box that long.
   */
  author?: CommentAuthor | undefined;
  /** The words, when you keep them yourself. */
  value?: string | undefined;
  /** The words at the start: those of the comment that is changed. Default `""`. */
  defaultValue?: string | undefined;
  onValueChange?: ((value: string) => void) | undefined;
  /** Shows a button that gives up. The box then takes the focus when it appears, and gives it back. */
  onCancel?: (() => void) | undefined;
  /** The name of the box. Default `"Write a comment"`. */
  label?: string | undefined;
  /** What stands in the box while it is empty. Default: its name. */
  placeholder?: string | undefined;
  /** The words of the button that sends. Default `"Comment"`. */
  submitLabel?: string | undefined;
  /** The most characters. More can be written, but not sent, so that nothing is cut off. */
  maxLength?: number | undefined;
  /**
   * The order of the comments beside it. What was sent stands above the box with `"oldest"`, and below it
   * with `"newest"`. Default: that of the thread around it, else `"oldest"`.
   */
  order?: Order | undefined;
  /** Default: that of the thread around it, else `"md"`. */
  size?: Size | undefined;
  /** The words it writes itself. Those you leave out stay in English. */
  labels?: Partial<CommentLabels> | undefined;
}

export type CommentFormProps = CommentFormOwnProps &
  Omit<PartProps<"div">, keyof CommentFormOwnProps | "children">;

const avatarSizes = { sm: "xs", md: "sm", lg: "md" } as const;

function Face({ author, size }: { author: CommentAuthor | undefined; size: Size }) {
  const nested = useContext(NestedContext);
  return (
    <Avatar
      aria-hidden="true"
      size={nested && size !== "lg" ? "xs" : avatarSizes[nested ? "md" : size]}
    >
      {author?.src && <AvatarImage src={author.src} alt="" />}
      <AvatarFallback>{author ? initialsOf(author.name) : ""}</AvatarFallback>
    </Avatar>
  );
}

/** Takes the focus when it appears, and gives it back to what had it before. */
function useBorrowedFocus(active: boolean) {
  const field = useRef<HTMLTextAreaElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  useIsomorphicLayoutEffect(() => {
    const element = field.current;
    if (!active || !element) return;
    const page = element.ownerDocument;
    const comment = element.closest<HTMLElement>("[data-slot=comment]");
    opener.current ??= page.activeElement as HTMLElement | null;
    element.focus();
    element.setSelectionRange(element.value.length, element.value.length);
    return () => {
      const root = element.getRootNode() as Document | ShadowRoot;
      if (!element.closest("form")?.contains(root.activeElement)) return;
      queueMicrotask(() => {
        // Only drawn again, as React does in development.
        if (element.isConnected) return;
        const back =
          opener.current?.isConnected && opener.current !== page.body
            ? opener.current
            : // The button that opened it had made room for it, or was in a menu.
              comment?.querySelector<HTMLElement>(
                "[data-slot=comment-actions] :is(button,a[href]):not(:disabled)",
              );
        back?.focus();
      });
    };
  }, [active]);
  return field;
}

/** A box to write a comment in, or to change one. Ctrl or Command with Enter sends it. */
export const CommentForm = forwardRef<HTMLElement, CommentFormProps>(function CommentForm(
  {
    onSubmit,
    author,
    value,
    defaultValue = "",
    onValueChange,
    onCancel,
    label,
    placeholder,
    submitLabel,
    maxLength,
    order,
    size,
    labels,
    ...props
  },
  ref,
) {
  const thread = useThread({ size, labels });
  const words = thread.labels;
  const outbox = useOutbox(onSubmit, words);
  const field = useRef<HTMLTextAreaElement>(null);
  const sent = author && (
    <OnTheirWay outbox={outbox} author={author} onLeave={() => field.current?.focus()} />
  );
  const above = (order ?? thread.order) === "oldest";
  return usePart(
    "div",
    "comment-form",
    cn("flex min-w-0 flex-col gap-4", textSizes[thread.size]),
    {
      ...props,
      children: (
        <ThreadContext.Provider value={thread}>
          {above && sent}
          <Box
            {...{ author, value, defaultValue, onValueChange, onCancel, maxLength, outbox }}
            field={field}
            label={label ?? words.write}
            placeholder={placeholder ?? label ?? words.write}
            submitLabel={submitLabel ?? words.submit}
          />
          {!above && sent}
          {outbox.region}
        </ThreadContext.Provider>
      ),
    },
    ref,
    { "data-size": thread.size },
  );
});

interface BoxProps
  extends Pick<
    CommentFormOwnProps,
    "author" | "value" | "defaultValue" | "onValueChange" | "onCancel" | "maxLength"
  > {
  outbox: Outbox;
  field: { current: HTMLTextAreaElement | null };
  label: string;
  placeholder: string;
  submitLabel: string;
  /** Whether the words are still there when the box comes back. */
  keepsWords?: boolean | undefined;
  /** Called once the words are out of the box. */
  onSent?: (() => void) | undefined;
}

function Box({
  author,
  value,
  defaultValue = "",
  onValueChange,
  onCancel,
  maxLength,
  outbox,
  field,
  label,
  placeholder,
  submitLabel,
  keepsWords = false,
  onSent,
}: BoxProps) {
  const { size, labels } = useContext(ThreadContext);
  const id = useId();
  const [text, setText] = useControllableState({ value, defaultValue, onValueChange });
  const [problem, setProblem] = useState("");
  const pending = outbox.waiting;
  const borrowed = useBorrowedFocus(Boolean(onCancel));
  const setField = useMergedRefs<HTMLTextAreaElement>(borrowed, field);

  const refuse = (message: string) => {
    setProblem(message);
    outbox.announce(message);
    field.current?.focus();
  };
  async function send() {
    if (pending) return;
    const words = text.trim();
    if (!words) return refuse(labels.empty);
    const over = maxLength === undefined ? 0 : countText(words) - maxLength;
    if (over > 0) return refuse(labels.tooLong(over));
    setProblem("");
    if (author) {
      setText("");
      onSent?.();
      void outbox.post(words);
      return;
    }
    if (await outbox.post(words, true)) {
      setText(defaultValue);
      onSent?.();
    } else setProblem(labels.failed);
  }

  const tall = size === "sm" ? "min-h-16" : "";
  return (
    <form
      data-slot="comment-box"
      noValidate
      className="flex min-w-0 gap-2.5"
      onSubmit={(event) => {
        event.preventDefault();
        // Not for a form that is around it in React's tree, though not on the page.
        event.stopPropagation();
        void send();
      }}
    >
      {author && <Face author={author} size={size} />}
      <div data-slot="comment-box-fields" className="flex min-w-0 flex-1 flex-col gap-2">
        <Textarea
          ref={setField}
          autoGrow
          aria-label={label}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? `${id}-problem` : undefined}
          aria-keyshortcuts="Control+Enter Meta+Enter"
          placeholder={placeholder}
          readOnly={pending}
          value={text}
          onValueChange={(next) => {
            setText(next);
            setProblem("");
          }}
          onKeyDown={(event) => {
            if (isSubmitKey(event, "mod-enter")) {
              event.preventDefault();
              void send();
            } else if (event.key === "Escape" && onCancel && !event.nativeEvent.isComposing) {
              // Not for the dialog around it. And nobody loses what they have changed by one key.
              event.preventDefault();
              event.stopPropagation();
              if (keepsWords || text === defaultValue) onCancel();
            }
          }}
          className={cn("max-h-80", tall)}
        />
        <div
          data-slot="comment-box-end"
          className="flex min-w-0 flex-wrap items-center justify-end gap-2"
        >
          <p
            id={`${id}-problem`}
            data-slot="comment-box-problem"
            className="me-auto min-w-0 text-destructive text-sm wrap-break-word empty:hidden"
          >
            {problem}
          </p>
          {maxLength !== undefined && (
            // A ring, which has room beside the buttons on a phone too.
            <CharacterCount
              value={text}
              max={maxLength}
              threshold={0.8}
              variant="ring"
              limitLabel={labels.limit(maxLength)}
              format={({ left }) => (left < 0 ? labels.tooLong(-left) : labels.left(left))}
            />
          )}
          {onCancel && (
            <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={onCancel}>
              {labels.cancel}
            </Button>
          )}
          <Button type="submit" size="sm" loading={pending}>
            {submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}

// ---- One comment.

export interface CommentOwnProps
  extends Pick<CommentHeaderOwnProps, "time" | "edited" | "badge" | "replyTo" | "state"> {
  author: CommentAuthor;
  /**
   * Its address on the page. The time links to `#` and this. Whoever comes by such a link finds the folds
   * around the comment open, the comment in view, and a tint on it for two seconds.
   */
  id?: string | undefined;
  /** What can be done with it, after Reply: buttons of size `sm` in `ghost`, a Menu, reactions. */
  actions?: ReactNode | undefined;
  /** A CommentReplies with the answers to it. */
  replies?: ReactNode | undefined;
  /**
   * Shows Reply, which opens a box under the comment. It gets the words, and may return a promise, as
   * `onSubmit` of CommentForm.
   */
  onReply?: ((text: string) => void | Promise<void>) | undefined;
  /** Who is reading: the author of an answer. Default: the `user` of the thread around it. */
  user?: CommentAuthor | undefined;
  /** Shows Retry when the state is `failed`. */
  onRetry?: (() => void) | undefined;
  /** Shows Delete when the state is `failed`. */
  onDelete?: (() => void) | undefined;
  /** The text and the pictures. Default: that of the thread around it, else `"md"`. */
  size?: Size | undefined;
  /** What it lies on. Default: that of the thread around it, else `"plain"`. */
  surface?: "plain" | "bubble" | "card" | undefined;
  /** The words it writes itself. Those you leave out stay in English. */
  labels?: Partial<CommentLabels> | undefined;
  /** What it says. Text keeps its line breaks. */
  children?: ReactNode | undefined;
}

export type CommentProps = CommentOwnProps & Omit<PartProps<"article">, keyof CommentOwnProps>;

/** How long a comment that a link led to is tinted. */
const TINTED = 2000;

/** Brings a comment into view when the page's address names it, and says for how long to tint it. */
function useAddressed(id: string | undefined, root: { current: HTMLElement | null }) {
  const reveal = useStableCallback(useContext(RevealContext));
  const [tinted, setTinted] = useState(false);
  useEffect(() => {
    const view = root.current?.ownerDocument.defaultView;
    if (!id || !view) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let left = false;
    const look = () => {
      clearTimeout(timer);
      let named = view.location.hash.slice(1);
      try {
        named = decodeURIComponent(named);
      } catch {
        // Not an address of ours.
      }
      setTinted(named === id);
      if (named !== id) return;
      reveal();
      timer = setTimeout(() => setTinted(false), TINTED);
      view.requestAnimationFrame(async () => {
        // The folds that open now push it down.
        const moving: Promise<unknown>[] = [];
        for (
          let fold = root.current?.closest("[data-slot=collapsible-content]");
          fold;
          fold = fold.parentElement?.closest("[data-slot=collapsible-content]")
        ) {
          for (const animation of fold.getAnimations?.() ?? []) moving.push(animation.finished);
        }
        await Promise.allSettled(moving);
        const element = root.current;
        if (left || !element) return;
        const { top } = element.getBoundingClientRect();
        // The browser has been there already, or the reader is.
        if (top < 0 || top > view.innerHeight * 0.6) element.scrollIntoView?.({ block: "start" });
      });
    };
    look();
    view.addEventListener("hashchange", look);
    return () => {
      left = true;
      clearTimeout(timer);
      view.removeEventListener("hashchange", look);
    };
  }, [id, root, reveal]);
  return tinted;
}

const surfaceClasses = {
  plain: "",
  bubble:
    "w-fit max-w-full rounded-(--glowyx-comment-radius,--theme(--radius-2xl)) bg-muted px-3 py-2 forced-colors:border",
  card: "rounded-(--glowyx-comment-radius,--theme(--radius-xl)) border border-border bg-card px-3.5 py-3 text-card-foreground",
};

/** One comment: who wrote it, when, what they said and what can be done with it. */
export const Comment = forwardRef<HTMLElement, CommentProps>(function Comment(
  {
    author,
    time,
    id,
    edited = false,
    badge,
    replyTo,
    state = "default",
    actions,
    replies,
    onReply,
    user,
    onRetry,
    onDelete,
    size,
    surface,
    labels,
    children,
    ...props
  },
  ref,
) {
  const base = useThread({ size, labels });
  const thread = useMemo(
    () => ({ ...base, surface: surface ?? base.surface, user: user ?? base.user }),
    [base, surface, user],
  );
  const words = thread.labels;
  const root = useRef<HTMLElement>(null);
  const ids = useId();
  const nested = useContext(NestedContext);
  const tinted = useAddressed(id, root);
  const removed = state === "removed";

  const [branch, setBranch] = useState<Branch | null>(null);
  const around = useMemo(
    () => ({
      ...{ author, time, edited, badge, replyTo, state },
      timeHref: id === undefined ? undefined : `#${encodeURIComponent(id)}`,
      nameId: `${ids}-name`,
      timeId: `${ids}-time`,
      setBranch,
    }),
    [author, time, edited, badge, replyTo, state, id, ids],
  );

  const [replying, setReplying] = useState(false);
  // Here and not in the box, which goes when it is closed.
  const [draft, setDraft] = useState("");
  const outbox = useOutbox(onReply, words);
  const replyButton = useRef<HTMLElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  const canReply = onReply !== undefined && !removed;
  const hasActions = actions != null && actions !== false && !removed;
  const failed = state === "failed" && (onRetry || onDelete);
  const row = (canReply || hasActions || failed) && (
    <CommentActions>
      {canReply && (
        <Button
          ref={replyButton}
          variant="ghost"
          size="sm"
          aria-label={words.replyTo(author.name)}
          aria-expanded={replying}
          onClick={() => setReplying(!replying)}
        >
          {words.reply}
        </Button>
      )}
      {failed && onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {words.retry}
        </Button>
      )}
      {failed && onDelete && (
        <Button variant="ghost" size="sm" onClick={onDelete}>
          {words.delete}
        </Button>
      )}
      {hasActions && actions}
    </CommentActions>
  );
  const onTheirWay = canReply && thread.user && (
    <OnTheirWay outbox={outbox} author={thread.user} onLeave={() => replyButton.current?.focus()} />
  );
  const newest = thread.order === "newest";
  const hasReplies = replies != null && replies !== false;
  const quiet = state === "pending" || state === "resolved" || removed;

  const content = (
    <AroundContext.Provider value={around}>
      <div
        data-slot="comment-content"
        className={cn(
          "min-w-0 rounded-md transition-[background-color,box-shadow] duration-500 motion-reduce:transition-none",
          surfaceClasses[thread.surface],
          tinted &&
            "bg-primary/10 shadow-[0_0_0_0.375rem_--theme(--color-primary/10%)] duration-150 forced-colors:outline-2 forced-colors:outline-[Highlight] forced-colors:outline-offset-4",
        )}
      >
        {removed ? (
          <p data-slot="comment-removed" className="text-muted-foreground italic">
            {words.removed}
          </p>
        ) : (
          <>
            <CommentHeader />
            <CommentBody className={quiet ? "text-muted-foreground" : ""}>{children}</CommentBody>
          </>
        )}
        {thread.surface === "card" && row}
      </div>
      {thread.surface !== "card" && row}
      {canReply && replying && (
        <div data-slot="comment-reply-box" className="mt-2 mb-1">
          <Box
            outbox={outbox}
            field={field}
            author={thread.user}
            label={words.replyTo(author.name)}
            placeholder={words.replyTo(author.name)}
            submitLabel={words.reply}
            value={draft}
            keepsWords
            onValueChange={setDraft}
            onCancel={() => setReplying(false)}
            onSent={() => {
              setReplying(false);
              branch?.setOpen(true);
            }}
          />
        </div>
      )}
      <NestedContext.Provider value={true}>
        <div data-slot="comment-below" className="flex min-w-0 flex-col gap-4 not-empty:mt-1">
          {newest && onTheirWay}
          {replies}
          {!newest && onTheirWay}
        </div>
      </NestedContext.Provider>
      {canReply && outbox.region}
    </AroundContext.Provider>
  );

  const article = usePart(
    "article",
    "comment",
    cn(
      "relative flex min-w-0 scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+1rem)] text-foreground",
      nested ? "gap-2" : "gap-2.5",
      textSizes[thread.size],
    ),
    {
      ...props,
      children: (
        <>
          <div data-slot="comment-side" className="flex shrink-0 flex-col items-center gap-1">
            <Face author={removed ? undefined : author} size={thread.size} />
            {hasReplies &&
              thread.lines === "threads" &&
              (!branch || (branch.open && !branch.empty)) && (
                // For the pointer alone: the button with the number of replies does the same for everybody.
                <button
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  data-slot="comment-line"
                  className="group/line flex min-h-0 w-6 flex-1 cursor-(--glowyx-cursor-action,pointer) justify-center border-0 bg-transparent p-0"
                  onClick={() => branch?.setOpen(false)}
                >
                  <span
                    data-slot="comment-line-mark"
                    className="h-full w-px bg-border transition-colors duration-150 group-hover/line:w-0.5 group-hover/line:bg-primary motion-reduce:transition-none forced-colors:bg-[CanvasText] forced-colors:group-hover/line:bg-[Highlight]"
                  />
                </button>
              )}
          </div>
          <div data-slot="comment-main" className="min-w-0 flex-1">
            {content}
          </div>
        </>
      ),
    },
    useMergedRefs<HTMLElement>(root, ref),
    {
      id,
      "data-status": state,
      "data-surface": thread.surface,
      "data-size": thread.size,
      "data-target": tinted ? "" : undefined,
      "aria-busy": state === "pending" || undefined,
      ...(removed
        ? { "aria-label": words.removed }
        : {
            "aria-labelledby":
              time != null && state !== "pending" && state !== "failed"
                ? `${ids}-name ${ids}-time`
                : `${ids}-name`,
          }),
    },
  );
  return <ThreadContext.Provider value={thread}>{article}</ThreadContext.Provider>;
});

// ---- Several.

/** Each child in an item of its own. */
const asItems = (children: ReactNode) =>
  Children.toArray(children).map((child, i) => (
    <li
      key={typeof child === "object" && "key" in child ? (child.key ?? i) : i}
      data-slot="comment-item"
      className="empty:hidden"
    >
      {child}
    </li>
  ));

export interface CommentRepliesOwnProps {
  /** How many there are, for the button. Default: how many children it has. */
  count?: number | undefined;
  /** Whether they show. */
  open?: boolean | undefined;
  /** Whether they do at the start. Default `true`. */
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** The comments. */
  children?: ReactNode | undefined;
}

export type CommentRepliesProps = CommentRepliesOwnProps &
  Omit<PartProps<"div">, keyof CommentRepliesOwnProps>;

/**
 * The answers to a comment, under a button that folds them. Folded ones stay in the page: the browser's
 * search and a link to one of them open the fold.
 */
export const CommentReplies = forwardRef<HTMLDivElement, CommentRepliesProps>(
  function CommentReplies(
    { count, open: openProp, defaultOpen = true, onOpenChange, children, className, ...props },
    ref,
  ) {
    const { size, labels } = useContext(ThreadContext);
    const { setBranch } = useContext(AroundContext);
    const revealParents = useContext(RevealContext);
    const [open, setOpen] = useControllableState({
      value: openProp,
      defaultValue: defaultOpen,
      onValueChange: onOpenChange,
      name: "open",
    });
    const items = asItems(children);
    const empty = items.length === 0;
    useIsomorphicLayoutEffect(() => {
      setBranch?.({ open, empty, setOpen });
      return () => setBranch?.(null);
    }, [open, empty, setOpen, setBranch]);
    const reveal = useCallback(() => {
      revealParents();
      setOpen(true);
    }, [revealParents, setOpen]);

    if (empty) return null;
    return (
      <Collapsible
        ref={ref}
        open={open}
        onOpenChange={setOpen}
        {...props}
        data-slot="comment-replies"
        className={cn("min-w-0", className)}
      >
        <CollapsibleTrigger
          render={<Button variant="ghost" size="sm" />}
          className="group/replies -ms-2.5 gap-1 px-2.5 text-muted-foreground print:hidden"
        >
          <ChevronRightIcon
            aria-hidden="true"
            data-slot="comment-replies-icon"
            className="transition-transform duration-150 group-aria-expanded/replies:rotate-90 motion-reduce:transition-none rtl:-scale-x-100"
          />
          {labels.replies(count ?? items.length)}
        </CollapsibleTrigger>
        <CollapsibleContent hiddenUntilFound className={textSizes[size]}>
          <RevealContext.Provider value={reveal}>
            <AroundContext.Provider value={{}}>
              <ol
                data-slot="comment-replies-list"
                className="m-0 flex list-none flex-col gap-4 p-0 pt-2"
              >
                {items}
              </ol>
            </AroundContext.Provider>
          </RevealContext.Provider>
        </CollapsibleContent>
      </Collapsible>
    );
  },
);

/** A comment as data, with the answers to it. */
export interface CommentData
  extends Pick<CommentOwnProps, "author" | "time" | "edited" | "badge" | "state"> {
  /** No other has it. Its address on the page is `comment-` and this. */
  id: string | number;
  body: ReactNode;
  replies?: readonly CommentData[] | undefined;
}

export interface CommentThreadOwnProps<Data extends CommentData> {
  /** What the thread is called, such as `"Comments"`. */
  label: string;
  /** The comments as data, with their replies inside. */
  comments?: readonly Data[] | undefined;
  /**
   * Draws one of `comments`. It gets all props that a Comment needs, its replies too: spread them, and add
   * what is yours. Default: a Comment with just those.
   */
  renderComment?: ((comment: Data, props: CommentProps) => ReactNode) | undefined;
  /** Shows Reply at each of `comments`. It gets the words and the comment they answer. */
  onReply?: ((text: string, comment: Data) => void | Promise<void>) | undefined;
  /** Who is reading. What they send is shown at once, under their name. */
  user?: CommentAuthor | undefined;
  /** How deep replies go. Deeper ones stay at the last level and say whom they answer. Default `3`. */
  maxDepth?: number | undefined;
  /**
   * Which of `comments` comes first: with `"newest"` they are sorted by their time, and those without one
   * come first. With `"oldest"`, and in replies, they stand as you give them. Default `"oldest"`.
   */
  order?: Order | undefined;
  /** Draws a line from each comment down along its replies, whose press folds them. Default `"threads"`. */
  lines?: "threads" | "none" | undefined;
  /** The text and the pictures of all of them. Default `"md"`. */
  size?: Size | undefined;
  /** What each of them lies on. Default `"plain"`. */
  surface?: "plain" | "bubble" | "card" | undefined;
  /** The words that they write themselves. Those you leave out stay in English. */
  labels?: Partial<CommentLabels> | undefined;
  /** Comments of your own, in place of `comments`. */
  children?: ReactNode | undefined;
}

export type CommentThreadProps<Data extends CommentData = CommentData> =
  CommentThreadOwnProps<Data> &
    Omit<PartProps<"section">, keyof CommentThreadOwnProps<Data> | "aria-label">;

const countAll = (comments: readonly CommentData[]): number =>
  comments.reduce((sum, { replies = [] }) => sum + 1 + countAll(replies), 0);

/** Its moment. One without a time, such as one on its way, is newer than all others. */
function momentOf({ time }: CommentData): number {
  try {
    return time == null ? Number.POSITIVE_INFINITY : epochOf(time);
  } catch {
    return Number.POSITIVE_INFINITY;
  }
}

const Thread = forwardRef<HTMLElement, CommentThreadProps>(function CommentThread(
  {
    label,
    comments,
    renderComment = (_, props) => <Comment {...props} />,
    onReply,
    user,
    maxDepth = 3,
    order = "oldest",
    lines = "threads",
    size,
    surface = "plain",
    labels,
    children,
    ...props
  },
  ref,
) {
  const base = useThread({ size, labels });
  const thread = useMemo(
    () => ({ ...base, surface, lines, order, user }),
    [base, surface, lines, order, user],
  );

  const draw = (some: readonly CommentData[], level: number, answered?: string): ReactElement[] =>
    some.flatMap((comment) => {
      const { id, body, replies = [], ...rest } = comment;
      const deepest = level >= maxDepth;
      const drawn = renderComment(comment, {
        ...rest,
        id: `comment-${id}`,
        replyTo: answered,
        children: body,
        ...(onReply && { onReply: (text: string) => onReply(text, comment) }),
        ...(!deepest &&
          replies.length > 0 && {
            replies: (
              <CommentReplies count={countAll(replies)}>{draw(replies, level + 1)}</CommentReplies>
            ),
          }),
      });
      const item = <CommentPlace key={id}>{drawn}</CommentPlace>;
      return deepest ? [item, ...draw(replies, level, comment.author.name)] : [item];
    });

  let content: ReactNode = children;
  if (comments) {
    const sorted =
      order === "newest" ? [...comments].sort((a, b) => momentOf(b) - momentOf(a) || 0) : comments;
    content = draw(sorted, 1);
  }
  const items = asItems(content);
  return usePart(
    "section",
    "comment-thread",
    cn("min-w-0", textSizes[thread.size]),
    {
      ...props,
      children: items.length > 0 && (
        <ThreadContext.Provider value={thread}>
          <ol
            data-slot="comment-thread-list"
            className="m-0 flex list-none flex-col gap-(--glowyx-comment-gap,--spacing(6)) p-0"
          >
            {items}
          </ol>
        </ThreadContext.Provider>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "aria-label": label, "data-order": order },
  );
});

/** Carries a key, whatever `renderComment` returns. */
function CommentPlace({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

/** Comments and the answers to them, from data or from children, in nested lists. */
export const CommentThread = Thread as <Data extends CommentData>(
  props: CommentThreadProps<Data> & RefAttributes<HTMLElement>,
) => ReactElement;
