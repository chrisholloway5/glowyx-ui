"use client";

import { cn } from "cn";
import { BadgeCheckIcon, ImageOffIcon, ThumbsUpIcon } from "lucide-react";
import {
  Children,
  type ComponentPropsWithoutRef,
  createContext,
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type MouseEvent,
  type ReactNode,
  useContext,
  useId,
} from "react";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useImageStatus } from "../../hooks/use-image-status.js";
import { useOptimisticValue } from "../../hooks/use-optimistic-value.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { Button } from "./button.js";
import { LoadMore, type LoadMoreOwnProps } from "./load-more.js";
import { LocalTime, type LocalTimeValue } from "./local-time.js";
import { RatingDisplay } from "./rating.js";
import { ShowMore, type ShowMoreOwnProps } from "./show-more.js";
import { Toggle } from "./toggle.js";

type Size = "sm" | "md";
type Variant = "plain" | "card";

export interface ReviewCardPhoto {
  /** The address of the picture, a small one. */
  src: string;
  /** What is in it. `""` when nobody said. */
  alt: string;
}

/** The words that a review writes itself. */
export interface ReviewCardLabels {
  /** What the stars say. Default "Rated 4 out of 5". */
  rating: (rating: string) => string;
  /** Behind the author's name, with `verified`. Default "Verified purchase". */
  verified: string;
  /** For an author without a name. Default "Anonymous". */
  anonymous: string;
  /** The review's name where it has no title, and at the end of the names of its buttons. Default "Review by Mara K.". */
  review: (author: string) => string;
  /** Default "Read more". */
  readMore: string;
  /** Default "Read less". */
  readLess: string;
  /** Default "Translate". */
  translate: string;
  /** Goes back from the translation. Default "Show original". */
  original: string;
  /** The name of a photo. Default "Photo 2 of 5 by Mara K.: the seam at the shoulder". */
  photo: (number: number, count: number, author: string, alt: string) => string;
  /** On the last photo when there are more. Default "+3". */
  more: (count: number) => string;
  /** The same for screen readers. Default "and 3 more". */
  moreName: (count: number) => string;
  /** On the button that takes a vote. Default "Helpful". */
  helpful: string;
  /** What screen readers say for the number on it. Default "12 people found this helpful". */
  votes: (count: number, written: string) => string;
  /** Over the shop's answer. Default "Reply from Oak and Loom", or "Reply". */
  reply: (author: string | undefined) => string;
  /** When a vote or a translation didn't arrive. Default "That didn't work. Try again." */
  failed: string;
}

const defaultLabels: ReviewCardLabels = {
  rating: (rating) => `Rated ${rating} out of 5`,
  verified: "Verified purchase",
  anonymous: "Anonymous",
  review: (author) => `Review by ${author}`,
  readMore: "Read more",
  readLess: "Read less",
  translate: "Translate",
  original: "Show original",
  photo: (number, count, author, alt) =>
    `Photo ${number} of ${count} by ${author}${alt ? `: ${alt}` : ""}`,
  more: (count) => `+${count}`,
  moreName: (count) => `and ${count} more`,
  helpful: "Helpful",
  votes: (count, written) => `${written} ${count === 1 ? "person" : "people"} found this helpful`,
  reply: (author) => (author ? `Reply from ${author}` : "Reply"),
  failed: "That didn't work. Try again.",
};

/** What a list says for all of its cards. */
interface ListLook {
  variant?: Variant | undefined;
  size?: Size | undefined;
  locale?: Intl.LocalesArgument | undefined;
  labels?: Partial<ReviewCardLabels> | undefined;
}

const ListContext = createContext<ListLook>({});

export interface ReviewCardOwnProps {
  /** From 0 to 5, in halves too. */
  rating: number;
  title?: string | undefined;
  /** Who wrote it. Without a name it says "Anonymous". */
  author?: string | undefined;
  /** The address of their picture. Without one, their initials are drawn. */
  authorImage?: string | undefined;
  /**
   * When it was written. A day such as `"2026-11-03"` is that day for everybody; a moment (an ISO text with
   * its zone, milliseconds or a Date) is written in the reader's own zone.
   */
  date?: LocalTimeValue | undefined;
  /** Says that the author bought it. A node takes the place of the words, such as one that explains them. Default `false`. */
  verified?: ReactNode | undefined;
  /** Text alone, or a card with a border. Default `"plain"`, or what a ReviewList around it says. */
  variant?: Variant | undefined;
  /** Default `"md"`, or what a ReviewList around it says. */
  size?: Size | undefined;
  /** The language of the review, such as `"de"`, so that it is spoken and hyphenated in it. */
  lang?: string | undefined;
  /** The level of the title's heading. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** The language of the dates and numbers. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<ReviewCardLabels> | undefined;
  /** The parts, the header first. */
  children?: ReactNode | undefined;
}

export type ReviewCardProps = ReviewCardOwnProps &
  Omit<PartProps<"article">, keyof ReviewCardOwnProps>;

interface Review extends Omit<ReviewCardOwnProps, "children" | "labels" | "variant"> {
  author: string;
  size: Size;
  titleId: string;
  words: ReviewCardLabels;
  /** "Review by Mara K." */
  name: string;
}

const ReviewContext = createContext<Review | null>(null);

function useReview(part: string): Review {
  const review = useContext(ReviewContext);
  if (review) return review;
  throw new Error(`Glowyx UI: ${part} belongs inside a ReviewCard.`);
}

/** One customer's review. Put a ReviewCardHeader in it, and the other parts as you need them. */
export const ReviewCard = forwardRef<HTMLElement, ReviewCardProps>(function ReviewCard(
  {
    rating,
    title,
    author,
    authorImage,
    date,
    verified,
    variant: ownVariant,
    size: ownSize,
    lang,
    headingLevel,
    locale: ownLocale,
    labels,
    children,
    ...props
  },
  ref,
) {
  const list = useContext(ListContext);
  const variant = ownVariant ?? list.variant ?? "plain";
  const size = ownSize ?? list.size ?? "md";
  const titleId = useId();
  const words = { ...defaultLabels, ...list.labels, ...labels };
  const writer = author?.trim() || words.anonymous;
  const name = words.review(writer);
  return usePart(
    "article",
    "review-card",
    cn(
      "relative flex min-w-0 flex-col",
      size === "sm" ? "gap-2.5 text-sm" : "gap-3 text-[0.9375rem]/relaxed",
      variant === "card" && [
        "rounded-(--glowyx-review-card-radius,--theme(--radius-xl)) border border-border bg-card text-card-foreground shadow-foreground/6 shadow-xs",
        size === "sm"
          ? "p-(--glowyx-review-card-pad,--spacing(4))"
          : "p-(--glowyx-review-card-pad,--spacing(5))",
      ],
    ),
    {
      ...props,
      children: (
        <ReviewContext.Provider
          value={{
            rating,
            title,
            author: writer,
            authorImage,
            date,
            verified,
            size,
            lang,
            headingLevel,
            locale: ownLocale ?? list.locale,
            titleId,
            words,
            name,
          }}
        >
          {children}
        </ReviewContext.Provider>
      ),
    },
    ref,
    {
      "data-variant": variant,
      "data-size": size,
      ...(title ? { "aria-labelledby": titleId } : { "aria-label": name }),
    },
  );
});

export type ReviewCardHeaderProps = Omit<PartProps<"div">, "children">;

/** The stars, the date, the title and who wrote it. */
export const ReviewCardHeader = forwardRef<HTMLElement, ReviewCardHeaderProps>(
  function ReviewCardHeader(props, ref) {
    const review = useReview("ReviewCardHeader");
    const { rating, title, author, authorImage, date, verified, lang, locale, words } = review;
    const language = useFormatLocale(locale);
    const Heading = `h${review.headingLevel ?? 3}` as const;
    return usePart(
      "div",
      "review-card-header",
      "flex min-w-0 flex-col gap-1.5",
      {
        ...props,
        children: (
          <>
            <div
              data-slot="review-card-line"
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1"
            >
              <RatingDisplay
                value={rating}
                size="sm"
                locale={locale}
                aria-label={words.rating(
                  new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(rating),
                )}
              />
              {date !== undefined && (
                <LocalTime
                  value={date}
                  timeStyle="none"
                  locale={locale}
                  fallback={null}
                  className="text-muted-foreground text-sm"
                />
              )}
            </div>
            {title && (
              <Heading
                id={review.titleId}
                lang={lang}
                dir="auto"
                data-slot="review-card-title"
                className="font-medium text-foreground text-[1.0625em]/snug wrap-anywhere"
              >
                {title}
              </Heading>
            )}
            <div
              data-slot="review-card-author"
              className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm"
            >
              <Avatar size="xs" aria-hidden="true">
                {authorImage && <AvatarImage src={authorImage} alt="" />}
                <AvatarFallback>
                  {author === words.anonymous ? "" : initialsOf(author)}
                </AvatarFallback>
              </Avatar>
              <span dir="auto" data-slot="review-card-name" className="min-w-0 wrap-anywhere">
                {author}
              </span>
              {verified && (
                <span
                  data-slot="review-card-verified"
                  className="inline-flex min-w-0 items-center gap-1 text-muted-foreground [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-success"
                >
                  {verified === true ? (
                    <>
                      <BadgeCheckIcon aria-hidden="true" />
                      {words.verified}
                    </>
                  ) : (
                    verified
                  )}
                </span>
              )}
            </div>
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

/** Line breaks that somebody typed stay, and a row of empty lines is one. */
const tidy = (text: string) =>
  text
    .replace(/\r\n?/g, "\n")
    .replace(/\n\s*\n/g, "\n\n")
    .trim();

/** A stranger's words: always text and never markup, in their own language and direction. */
function Words({ lang, children }: { lang?: string | undefined; children: ReactNode }) {
  return (
    <div
      lang={lang}
      dir="auto"
      data-slot="review-card-text"
      className="max-w-[65ch] whitespace-pre-line wrap-anywhere"
    >
      {typeof children === "string" ? tidy(children) : children}
    </div>
  );
}

const linkClasses = "h-6 px-0 text-[0.8125rem]";

export interface ReviewCardBodyOwnProps
  extends Pick<ShowMoreOwnProps, "open" | "defaultOpen" | "onOpenChange"> {
  /** What they wrote. */
  children?: ReactNode | undefined;
  /** How many lines show before "Read more". Default `6`. */
  maxLines?: number | undefined;
  /** The same in the reader's language. */
  translation?: string | undefined;
  /** Whether the translation shows, when you hold that yourself. */
  translated?: boolean | undefined;
  /** Whether it shows at the start. Default `false`. */
  defaultTranslated?: boolean | undefined;
  /** Runs when somebody goes to the translation or back. */
  onTranslatedChange?: ((translated: boolean) => void) | undefined;
  /**
   * Fetches the translation when somebody asks for it. Put it in `translation` before the promise settles.
   * Without this and without a `translation` there is no button.
   */
  onTranslate?: (() => Promise<unknown> | unknown) | undefined;
}

export type ReviewCardBodyProps = ReviewCardBodyOwnProps &
  Omit<PartProps<"div">, keyof ReviewCardBodyOwnProps>;

/** The text. A long one is folded, with a button that is there only when something is hidden. */
export const ReviewCardBody = forwardRef<HTMLElement, ReviewCardBodyProps>(function ReviewCardBody(
  {
    children,
    maxLines = 6,
    open,
    defaultOpen,
    onOpenChange,
    translation,
    translated,
    defaultTranslated = false,
    onTranslatedChange,
    onTranslate,
    ...props
  },
  ref,
) {
  const { words, name, lang } = useReview("ReviewCardBody");
  const [wanted, setWanted] = useControllableState({
    value: translated,
    defaultValue: defaultTranslated,
    onValueChange: onTranslatedChange,
    name: "translated",
  });
  const fetching = useAsyncAction(async () => onTranslate?.(), {
    onSuccess: () => setWanted(true),
  });
  // An empty one is what many services send for none.
  const hasTranslation = Boolean(translation);
  const shown = wanted && hasTranslation;
  const element = usePart(
    "div",
    "review-card-body",
    "flex min-w-0 flex-col items-start",
    {
      ...props,
      children: (
        <>
          <ShowMore
            lines={maxLines}
            open={open}
            defaultOpen={defaultOpen}
            onOpenChange={onOpenChange}
            size="sm"
            moreLabel={words.readMore}
            lessLabel={words.readLess}
            hiddenLabel={name}
            className="w-full"
          >
            {/* The translation is in the language of the page. */}
            {shown ? <Words>{translation}</Words> : <Words lang={lang}>{children}</Words>}
          </ShowMore>
          {(hasTranslation || onTranslate) && (
            <Button
              variant="link"
              size="sm"
              data-slot="review-card-translate"
              className={cn(linkClasses, "mt-1")}
              loading={fetching.pending}
              onClick={() => {
                if (hasTranslation) setWanted(!shown);
                else void fetching.run();
              }}
            >
              <span data-slot="review-card-translate-label">
                {shown ? words.original : words.translate}
              </span>{" "}
              <span data-slot="review-card-hidden" className="sr-only">
                {name}
              </span>
            </Button>
          )}
          {fetching.error !== null && !shown && <Failed>{words.failed}</Failed>}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
  const isEmpty =
    typeof children === "string" ? !children.trim() : Children.toArray(children).length === 0;
  return isEmpty ? null : element;
});

function Failed({ children }: { children: ReactNode }) {
  return (
    <span
      role="alert"
      data-slot="review-card-failed"
      className="text-destructive text-sm forced-colors:font-semibold"
    >
      {children}
    </span>
  );
}

export interface ReviewCardPhotosOwnProps {
  /** Their pictures. Without any, nothing is drawn. */
  photos: readonly ReviewCardPhoto[];
  /** How many show. The last one says how many more there are. Default `4`. */
  maxVisible?: number | undefined;
  /**
   * Runs with the number of the pressed photo, from 0: open your lightbox there. Without it the photos can't
   * be pressed, and all of them show.
   */
  onPhotoClick?: ((index: number, event: MouseEvent<HTMLButtonElement>) => void) | undefined;
}

export type ReviewCardPhotosProps = ReviewCardPhotosOwnProps &
  Omit<PartProps<"ul">, keyof ReviewCardPhotosOwnProps | "children">;

/** Loads when it comes near, and says so when there is no picture. */
function Photo({ src, alt }: ReviewCardPhoto) {
  const { status, ...image } = useImageStatus(src);
  return status === "error" ? (
    <span
      data-slot="review-card-photo-missing"
      className="flex size-full items-center justify-center text-muted-foreground [&>svg]:size-5"
      {...(alt && { role: "img", "aria-label": alt })}
    >
      <ImageOffIcon aria-hidden="true" />
    </span>
  ) : (
    <img
      {...image}
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      data-slot="review-card-photo-image"
      className="size-full object-cover"
    />
  );
}

/** The author's pictures, small. */
export const ReviewCardPhotos = forwardRef<HTMLElement, ReviewCardPhotosProps>(
  function ReviewCardPhotos({ photos, maxVisible = 4, onPhotoClick, ...props }, ref) {
    const { words, author, size } = useReview("ReviewCardPhotos");
    const most = Math.max(1, maxVisible);
    // A number in the place of one photo saves nothing.
    const shown = onPhotoClick && photos.length > most + 1 ? photos.slice(0, most) : photos;
    const rest = photos.length - shown.length;
    const tile = cn(
      "relative block overflow-hidden rounded-[min(calc(var(--radius)*0.625),0.75rem)] border border-border bg-muted",
      size === "sm"
        ? "size-(--glowyx-review-card-photo-size,--spacing(14))"
        : "size-(--glowyx-review-card-photo-size,--spacing(18))",
    );
    const element = usePart(
      "ul",
      "review-card-photos",
      "m-0 flex min-w-0 list-none flex-wrap gap-2 p-0",
      {
        ...props,
        children: shown.map(({ src, alt }, index) => {
          const more = index === shown.length - 1 ? rest : 0;
          const name = words.photo(index + 1, photos.length, author, alt);
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: a picture may be there twice, and none of them moves
            <li key={index} data-slot="review-card-photo" className="flex">
              {onPhotoClick ? (
                <button
                  type="button"
                  data-slot="review-card-photo-button"
                  aria-label={more > 0 ? `${name}, ${words.moreName(more)}` : name}
                  onClick={(event) => onPhotoClick(index, event)}
                  className={cn(
                    tile,
                    "cursor-(--glowyx-cursor-action,pointer) p-0 transition-[border-color] duration-150 hover:border-foreground/60 motion-reduce:transition-none",
                    "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
                  )}
                >
                  <Photo src={src} alt="" />
                  {more > 0 && (
                    <span
                      // Or a page from right to left writes "3+".
                      dir="auto"
                      data-slot="review-card-photo-more"
                      className="absolute inset-0 flex items-center justify-center bg-black/60 font-medium text-base text-white tabular-nums forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]"
                    >
                      {words.more(more)}
                    </span>
                  )}
                </button>
              ) : (
                <span data-slot="review-card-photo-frame" className={tile}>
                  <Photo src={src} alt={name} />
                </span>
              )}
            </li>
          );
        }),
      },
      ref,
      // Safari takes a list without bullets for no list.
      { role: "list" },
    );
    return photos.length === 0 ? null : element;
  },
);

export interface ReviewCardFactsOwnProps {
  /** Such as `{ label: "Size bought", value: "M" }`. Without any, nothing is drawn. */
  facts: readonly { label: string; value: ReactNode }[];
}

export type ReviewCardFactsProps = ReviewCardFactsOwnProps &
  Omit<PartProps<"dl">, keyof ReviewCardFactsOwnProps | "children">;

/** What helps others to judge it: the size they bought, their height, how long they have had it. */
export const ReviewCardFacts = forwardRef<HTMLElement, ReviewCardFactsProps>(
  function ReviewCardFacts({ facts, ...props }, ref) {
    const element = usePart(
      "dl",
      "review-card-facts",
      "m-0 flex min-w-0 flex-wrap gap-x-5 gap-y-1 text-sm",
      {
        ...props,
        children: facts.map(({ label, value }) => (
          <div
            key={label}
            data-slot="review-card-fact"
            className="flex min-w-0 flex-wrap gap-x-1.5"
          >
            <dt
              data-slot="review-card-fact-label"
              className="min-w-0 text-muted-foreground wrap-anywhere"
            >
              {label}
            </dt>
            <dd
              // Or a page from right to left writes "cm 172".
              dir="auto"
              data-slot="review-card-fact-value"
              className="m-0 min-w-0 font-medium wrap-anywhere"
            >
              {value}
            </dd>
          </div>
        )),
      },
      ref,
    );
    return facts.length === 0 ? null : element;
  },
);

export interface ReviewCardVoteOwnProps {
  /** How many found it helpful, the visitor included if they did. Default `0`, which shows no number. */
  helpful?: number | undefined;
  /** Whether the visitor did, as your server has it. Default `false`. */
  voted?: boolean | undefined;
  /**
   * Runs when somebody votes, and when they take it back. The button and its number answer at once. A
   * promise that is rejected puts them back.
   */
  onVotedChange?: ((voted: boolean) => Promise<unknown> | unknown) | undefined;
  /** Takes it out of use, such as for the author's own review. Default `false`. */
  disabled?: boolean | undefined;
}

export type ReviewCardVoteProps = ReviewCardVoteOwnProps &
  Omit<PartProps<"div">, keyof ReviewCardVoteOwnProps>;

/** Asks whether the review helped. A second press takes the vote back. Its children stand beside it. */
export const ReviewCardVote = forwardRef<HTMLElement, ReviewCardVoteProps>(function ReviewCardVote(
  { helpful = 0, voted = false, onVotedChange, disabled, children, ...props },
  ref,
) {
  const { words, name, locale } = useReview("ReviewCardVote");
  const language = useFormatLocale(locale);
  const vote = useOptimisticValue({
    value: voted,
    onCommit: async (next: boolean) => {
      await onVotedChange?.(next);
    },
  });
  const count = Math.max(0, helpful + Number(vote.value) - Number(voted));
  const written = new Intl.NumberFormat(language).format(count);
  return usePart(
    "div",
    "review-card-vote",
    "flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1",
    {
      ...props,
      children: (
        <>
          <Toggle
            variant="outline"
            size="sm"
            data-slot="review-card-helpful"
            disabled={disabled}
            pressed={vote.value}
            onPressedChange={(next) => vote.set(next)}
            className="h-auto min-h-8 whitespace-normal py-1"
          >
            <ThumbsUpIcon aria-hidden="true" />
            <span data-slot="review-card-helpful-label">{words.helpful}</span>
            {count > 0 && (
              <span
                aria-hidden="true"
                data-slot="review-card-helpful-count"
                className="font-normal text-muted-foreground tabular-nums"
                suppressHydrationWarning
              >
                {written}
              </span>
            )}
            {/* In one piece with its comma, or screen readers run the two together. */}
            <span data-slot="review-card-hidden" className="sr-only" suppressHydrationWarning>
              {`${count > 0 ? `, ${words.votes(count, written)}` : ""}, ${name}`}
            </span>
          </Toggle>
          {vote.error !== null && <Failed>{words.failed}</Failed>}
          {children}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});

export interface ReviewCardReplyOwnProps {
  /** Who answers, such as the shop. */
  author?: string | undefined;
  /** When, as on ReviewCard. */
  date?: LocalTimeValue | undefined;
  /** What they say. */
  children?: ReactNode | undefined;
}

export type ReviewCardReplyProps = ReviewCardReplyOwnProps &
  Omit<PartProps<"div">, keyof ReviewCardReplyOwnProps>;

/** The shop's answer. It is a part of the review and no review of its own. */
export const ReviewCardReply = forwardRef<HTMLElement, ReviewCardReplyProps>(
  function ReviewCardReply({ author, date, children, ...props }, ref) {
    const { words, locale, size } = useReview("ReviewCardReply");
    const title = words.reply(author);
    return usePart(
      "div",
      "review-card-reply",
      cn(
        "flex min-w-0 flex-col gap-1 rounded-e-lg border-primary/50 border-s-2 bg-muted text-sm",
        size === "sm" ? "px-3 py-2.5" : "px-4 py-3",
      ),
      {
        ...props,
        children: (
          <>
            <div
              data-slot="review-card-line"
              className="flex flex-wrap items-baseline justify-between gap-x-3"
            >
              <span
                data-slot="review-card-reply-title"
                className="min-w-0 font-medium wrap-anywhere"
              >
                {title}
              </span>
              {date !== undefined && (
                <LocalTime
                  value={date}
                  timeStyle="none"
                  locale={locale}
                  fallback={null}
                  className="text-muted-foreground"
                />
              )}
            </div>
            <Words>{children}</Words>
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      { role: "group", "aria-label": title },
    );
  },
);

export interface ReviewListOwnProps
  extends ListLook,
    Partial<Pick<LoadMoreOwnProps, "onLoadMore" | "hasMore" | "loaded" | "total">> {
  /** The name of the list, for screen readers. Default `"Reviews"`. */
  label?: string | undefined;
  /** Stands above the list, such as a Select that sorts it. */
  controls?: ReactNode | undefined;
  /** What stands there without a review. Default `"No reviews yet."`. */
  emptyLabel?: ReactNode | undefined;
  /** The words of the button that loads more. */
  loadMoreLabels?: LoadMoreOwnProps["labels"] | undefined;
  /** A ReviewCard for each review, with a `key`. */
  children?: ReactNode | undefined;
}

export type ReviewListProps = ReviewListOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof ReviewListOwnProps>;

/** Reviews below each other, with room for a sort control and a button that loads more. */
export const ReviewList = forwardRef<HTMLDivElement, ReviewListProps>(function ReviewList(
  {
    label = "Reviews",
    controls,
    emptyLabel = "No reviews yet.",
    variant = "plain",
    size,
    locale,
    labels,
    onLoadMore,
    hasMore = false,
    loaded,
    total,
    loadMoreLabels,
    className,
    children,
    ...props
  },
  ref,
) {
  const reviews = Children.toArray(children);
  return (
    <ListContext.Provider value={{ variant, size, locale, labels }}>
      <div
        {...props}
        ref={ref}
        data-slot="review-list"
        className={cn("flex min-w-0 flex-col gap-4", className)}
      >
        {controls}
        {reviews.length > 0 ? (
          <ul
            // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without bullets for no list
            role="list"
            aria-label={label}
            data-slot="review-list-items"
            className={cn(
              "m-0 flex min-w-0 list-none flex-col p-0",
              variant === "card" && "gap-(--glowyx-review-card-gap,--spacing(4))",
            )}
          >
            {reviews.map((review, index) => (
              <li
                key={isValidElement(review) && review.key !== null ? review.key : index}
                data-slot="review-list-item"
                className={cn(
                  "min-w-0",
                  variant === "plain" &&
                    "border-border not-first:border-t not-first:pt-(--glowyx-review-card-gap,--spacing(6)) pb-(--glowyx-review-card-gap,--spacing(6))",
                )}
              >
                {review}
              </li>
            ))}
          </ul>
        ) : (
          !hasMore && (
            <p data-slot="review-list-empty" className="py-6 text-muted-foreground text-sm">
              {emptyLabel}
            </p>
          )
        )}
        {onLoadMore && (hasMore || reviews.length > 0) && (
          <LoadMore
            onLoadMore={onLoadMore}
            hasMore={hasMore}
            loaded={loaded}
            total={total}
            variant={total === undefined ? "button" : "progress"}
            labels={loadMoreLabels}
          />
        )}
      </div>
    </ListContext.Provider>
  );
});
