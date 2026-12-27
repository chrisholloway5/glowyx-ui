"use client";

import { Accordion as BaseAccordion } from "@base-ui/react/accordion";
import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import {
  Children,
  createContext,
  createElement,
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { flushSync } from "react-dom";
import { useEventListener } from "../../hooks/use-event-listener.js";
import { useHash } from "../../hooks/use-hash.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { cardClasses } from "../../lib/card-classes.js";
import { formatDate } from "../../lib/date-format.js";
import type { PlainDate } from "../../lib/date-utils.js";
import type { Question } from "../../lib/question-list-text.js";
import { focusTarget } from "../../lib/skip-link-target.js";
import { textClasses } from "../../lib/type-classes.js";
import { typeOf, unwrapElement } from "../../lib/unwrap-element.js";
import { Accordion, AccordionContent, AccordionItem, type AccordionProps } from "./accordion.js";
import { CopyButton } from "./copy-button.js";
import { SectionItemTitle } from "./section-parts.js";

type Layout = "lines" | "cards" | "open";
type Level = 2 | 3 | 4 | 5 | 6;

/** The words that the list writes itself. */
export interface QuestionListLabels {
  /** The button beside an answer. Default "Copy link to: How do refunds work?". */
  copyLink: (question: string) => string;
  /** What it says once the link is on the clipboard. Default "Link copied". */
  linkCopied: string;
  /** What it says when the browser refused. Default "Link not copied". */
  linkNotCopied: string;
  /** Below an answer that has a date. Default "Updated March 14, 2026". */
  updated: (date: string) => string;
}

const englishLabels: QuestionListLabels = {
  copyLink: (question) => `Copy link to: ${question}`,
  linkCopied: "Link copied",
  linkNotCopied: "Link not copied",
  updated: (date) => `Updated ${date}`,
};

interface List {
  layout: Layout;
  /** One question is all there is, so its answer shows. */
  alone: boolean;
  headingLevel?: Level | undefined;
  linkable: boolean;
  locale: Intl.LocalesArgument;
  labels: QuestionListLabels;
  /** What the page's address names. */
  hash: string;
  /** Opens a question for the address, once. */
  arrive: (id: string, place: HTMLElement | null) => void;
}

const ListContext = createContext<List>({
  layout: "open",
  alone: true,
  linkable: false,
  locale: "en-US",
  labels: englishLabels,
  hash: "",
  arrive() {},
});

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** An answer that closes: once it has, it is hidden. */
const closing = "[data-slot=accordion-content][data-closed]:not([hidden])";

/**
 * Opens the answer that the page's address names, when the page loads and whenever a link leads there. The id
 * is on the button of the question, so the browser itself scrolls to it and gives it the focus. This does so
 * where the browser doesn't: for a list that only a script draws, and for a router's links.
 */
function useAddressed() {
  const [hash] = useHash();
  /** The question that has been opened for this address. A search may take it away and bring it back. */
  const met = useRef<string | undefined>(undefined);
  /** The address that the browser has gone to itself. */
  const gone = useRef("");

  const arrive = useStableCallback(async (id: string, place: HTMLElement | null) => {
    if (!place || met.current === id) return;
    met.current = id;
    // By then the browser has gone there, or back to where the reader was.
    await nextFrame();
    const isThere = gone.current === location.hash;
    gone.current = "";
    const { top } = place.getBoundingClientRect();
    const inView = top >= 0 && top < innerHeight;
    // As the browser's find in page opens it: without a movement, and Base UI keeps it in its own state.
    const panel = place
      .closest("[data-slot=question]")
      ?.querySelector("[data-slot=accordion-content]:not([data-open])");
    flushSync(() => void panel?.dispatchEvent(new Event("beforematch")));
    // After Back the reader may be further down the page, and stays there.
    if (isThere && !inView) return;
    const block = isThere ? "nearest" : "start";
    const stay = () => place.scrollIntoView?.({ block, behavior: "instant" });
    stay();
    if (!isThere) focusTarget(place);
    // Where one answer shows at a time, another above it closes now, and would pull it out of sight.
    const list = place.closest("[data-slot=question-list]");
    while (place.isConnected && list?.querySelector(closing)) {
      await nextFrame();
      stay();
    }
  });

  // The effects of the questions in the list run before this one.
  useEffect(() => {
    // While React takes over a server's HTML the hook knows no address yet. The browser does.
    if (!hash) gone.current = location.hash;
    if (met.current !== hash) met.current = undefined;
  }, [hash]);

  // It comes for links, for Back and for Forward, and not when a script writes the address.
  useEventListener("popstate", () => {
    gone.current = location.hash;
  });
  // The same link once more changes nothing in the address.
  useEventListener("click", ({ target }) => {
    const link = (target as Partial<Element>).closest?.<HTMLAnchorElement>("a[href]");
    if (link?.href !== location.href) return;
    const place = document.getElementById(hash);
    if (!place?.matches("[data-slot^=question-]")) return;
    met.current = undefined;
    void arrive(hash, place);
  });
  return { hash, arrive };
}

/** The address of a question on this page. */
function addressOf(id: string): string {
  const url = new URL(location.href);
  url.hash = encodeURIComponent(id);
  return url.href;
}

/** A day in the locale's own way, and nothing for a text that is none. */
function writtenDate(date: string, locale: Intl.LocalesArgument): string {
  try {
    return formatDate(date.slice(0, 10) as PlainDate, { locale, dateStyle: "long" });
  } catch {
    return "";
  }
}

/** A text in its paragraphs. Elements stay as they are. */
function paragraphsOf(answer: ReactNode): ReactNode {
  if (typeof answer !== "string") return answer;
  return (
    answer
      .trim()
      .split(/\n\s*\n/)
      // biome-ignore lint/suspicious/noArrayIndexKey: the paragraphs of one text, in its order
      .map((paragraph, i) => <p key={i}>{paragraph}</p>)
  );
}

/** The question-list's element, or a question's, where nothing opens and closes. */
const Plain = forwardRef<HTMLElement, PartProps<"div">>(function Plain(props, ref) {
  return usePart("div", "question", "", props, ref);
});

const pad = "py-(--glowyx-accordion-pad,--spacing(4))";

/** Where the page comes to rest when a link leads to a question. */
const place =
  "scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+1rem)]";

/** On paper no page ends between a question and its answer. */
const whole = "print:break-inside-avoid-page";

const card = cn(
  cardClasses,
  "gap-0 py-0 last:border-b-(length:--glowyx-card-line,var(--glowyx-line,1px)) data-open:border-foreground/25",
);

const triggerClasses = [
  "group/trigger flex w-full min-w-0 cursor-(--glowyx-cursor-action,pointer) items-start justify-between gap-4 text-start",
  // The ring stands off the words and off the lines, takes up no room and makes nothing scroll. It is
  // positioned only with the focus: at rest the button would lie over a header that sticks.
  "focus-visible:relative focus-visible:outline-hidden focus-visible:before:pointer-events-none focus-visible:before:absolute focus-visible:before:inset-y-1.5 focus-visible:before:rounded-md focus-visible:before:ring-(length:--glowyx-ring-width,3px) focus-visible:before:ring-ring",
];

/** Closed answers show on paper, and where no script could open them. */
const contentClasses =
  "print:block! print:h-auto! print:[content-visibility:visible]! noscript:block! noscript:h-auto! noscript:[content-visibility:visible]!";

/**
 * Text as it comes, with or without Tailwind's reset. What stands in `:where()` loses to a class of the
 * caller's. A gap weighs as much as a tag: a reset for every element weighs nothing, and would take it
 * away in a page without Tailwind.
 */
const answerClasses = cn(
  "wrap-break-word max-w-[65ch]",
  textClasses({ size: "body", tone: "muted", wrap: "pretty" }),
  "[&>:first-child]:mt-0 [&>:last-child]:mb-0",
  "[:where(&)>:is(p,ul,ol,dl,pre,blockquote,table,figure):where(:not(:first-child))]:mt-3",
  "[:where(&)>:is(ul,ol)]:ps-5 [:where(&)>:where(ul)]:list-disc [:where(&)>:where(ol)]:list-decimal [:where(&)>:where(ul,ol)>li:where(:not(:first-child))]:mt-1",
  // A colour alone doesn't show that something is a link.
  "[:where(&)_:where(a:not([data-slot]))]:text-foreground [:where(&)_:where(a:not([data-slot]))]:underline [:where(&)_:where(a:not([data-slot]))]:underline-offset-4",
);

export interface QuestionItemOwnProps {
  /** The question with its answer. */
  question: Question;
  /** What stands for the words of the question, such as the same words with those marked that were found. */
  heading?: ReactNode | undefined;
  /** A line under a closed question, such as the place in its answer that was found. */
  note?: ReactNode | undefined;
}

export type QuestionItemProps = QuestionItemOwnProps &
  Omit<PartProps<"div">, keyof QuestionItemOwnProps>;

/** One question in a QuestionList. Children take the place of its answer. */
export const QuestionItem = forwardRef<HTMLElement, QuestionItemProps>(function QuestionItem(
  { question, heading, note, className, children, ...props },
  ref,
) {
  const { layout, alone, headingLevel, linkable, locale, labels, hash, arrive } =
    useContext(ListContext);
  const { id, updated = "" } = question;
  const target = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (hash === id) arrive(id, target.current);
  }, [hash, id, arrive]);

  const isCard = layout === "cards";
  const inset = isCard && "px-5";
  const written = writtenDate(updated, locale);
  const words = heading ?? question.question;
  const title = {
    "data-slot": "question-heading",
    render: headingLevel && createElement(`h${headingLevel}`),
    className: cn(
      "wrap-anywhere",
      textClasses({
        size: "body",
        weight: layout === "open" ? "semibold" : "medium",
        wrap: "pretty",
      }),
    ),
  };
  const answer = (
    <div data-slot="question-answer" className={answerClasses}>
      {children ?? paragraphsOf(question.answer)}
      {written && (
        <p data-slot="question-updated" className="mt-0! pt-3 text-xs">
          <time dateTime={updated.slice(0, 10)} suppressHydrationWarning>
            {labels.updated(written)}
          </time>
        </p>
      )}
    </div>
  );
  /** The answer with its button, which stands below the chevron. */
  const row = (body: ReactNode, shown: boolean) => (
    <div
      data-slot="question-body"
      className="flex items-start gap-4 *:first:min-w-0 *:first:flex-1"
    >
      {body}
      {linkable && shown && (
        <CopyButton
          value={() => addressOf(id)}
          label={labels.copyLink(question.question)}
          copiedLabel={labels.linkCopied}
          errorLabel={labels.linkNotCopied}
          shape="link"
          size="sm"
          className="-me-2 -mt-1 shrink-0 text-muted-foreground print:hidden noscript:hidden"
        />
      )}
    </div>
  );

  if (layout === "open" || alone) {
    return (
      <Plain
        ref={ref}
        {...props}
        className={cn(
          isCard && card,
          whole,
          "flex min-w-0 flex-col gap-1.5",
          layout !== "open" && pad,
          inset,
          className,
        )}
      >
        <SectionItemTitle ref={target} id={id} {...title} className={cn(title.className, place)}>
          {words}
        </SectionItemTitle>
        {row(answer, true)}
      </Plain>
    );
  }
  return (
    <AccordionItem
      ref={ref as ForwardedRef<HTMLDivElement>}
      value={id}
      data-slot="question"
      {...props}
      className={cn("group/question", whole, isCard && card, className)}
    >
      <BaseAccordion.Header render={<SectionItemTitle {...title} />}>
        <BaseAccordion.Trigger
          ref={target}
          id={id}
          data-slot="question-trigger"
          className={cn(
            triggerClasses,
            pad,
            inset,
            isCard ? "focus-visible:before:inset-x-2" : "focus-visible:before:-inset-x-2",
            place,
          )}
        >
          <span data-slot="question-label" className="min-w-0">
            {words}
          </span>
          <ChevronDownIcon
            aria-hidden="true"
            data-slot="question-chevron"
            className="mt-[calc((1lh-1rem)/2)] size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover/trigger:text-foreground group-data-panel-open/trigger:rotate-180 motion-reduce:transition-none forced-colors:text-current print:hidden noscript:hidden"
          />
        </BaseAccordion.Trigger>
      </BaseAccordion.Header>
      {note && (
        <div
          data-slot="question-note"
          className={cn(
            "wrap-break-word -mt-2 pb-(--glowyx-accordion-pad,--spacing(4)) group-data-open/question:hidden print:hidden noscript:hidden",
            textClasses({ size: "body-sm", tone: "muted" }),
            inset,
          )}
        >
          {note}
        </div>
      )}
      <AccordionContent
        // Base UI writes `hidden="until-found"` itself. React would write a plain `hidden` into the server's HTML,
        // which Tailwind's reset lets nothing show again: neither paper nor a browser without scripts. Until
        // the script is there, a class hides it.
        className={cn(
          "data-closed:data-starting-style:not-[[hidden]]:hidden",
          contentClasses,
          inset,
        )}
        render={(own, { hidden }) => (
          <div {...own} hidden={own.hidden ? undefined : own.hidden}>
            {row(own.children, !hidden)}
          </div>
        )}
      >
        {answer}
      </AccordionContent>
    </AccordionItem>
  );
});

/** Whether one question is all there is. What a component of the caller's draws can't be counted. */
function isOne(children: ReactNode): boolean {
  const all = Children.toArray(children);
  const only = unwrapElement(all[0]);
  return all.length === 1 && isValidElement(only) && typeOf(only) === QuestionItem;
}

export interface QuestionListOwnProps {
  /** The questions with their answers. QuestionItem children take their place. */
  questions?: readonly Question[] | undefined;
  /**
   * `lines` has hairlines between the questions, and `cards` a card for each. `open` shows every answer, for
   * short ones, and has nothing to press. Default `"lines"`.
   */
  layout?: Layout | undefined;
  /** Lets several answers show at once, so that none closes while it is compared. Default `true`. */
  multiple?: boolean | undefined;
  /** The ids of the questions that are open. Use with `onValueChange` to control the list. */
  value?: readonly string[] | undefined;
  /** The ids of those that are open at first. By default none is. */
  defaultValue?: readonly string[] | undefined;
  /** Called with the ids of the open questions when one opens or closes, also when the address opens it. */
  onValueChange?: AccordionProps<string>["onValueChange"] | undefined;
  /** The level of the questions as headings. Default: one below the title of the Section they stand in. */
  headingLevel?: Level | undefined;
  /** A button beside an open answer that copies the link to it. Default `true`, and `false` in the layout `open`. */
  linkable?: boolean | undefined;
  /** The language of the dates. Default `"en-US"`. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words that it writes itself, for another language. */
  labels?: Partial<QuestionListLabels> | undefined;
}

export type QuestionListProps = QuestionListOwnProps &
  Omit<PartProps<"div">, keyof QuestionListOwnProps>;

const lists: Readonly<Record<Layout, string>> = {
  lines: "",
  cards: "gap-(--glowyx-question-list-gap,--spacing(2))",
  open: "flex w-full flex-col gap-(--glowyx-question-list-gap,--spacing(7))",
};

/**
 * Questions that open to their answers. Each has an address: a link that ends in `#` and its id opens it. A
 * question that is alone in its list shows its answer.
 */
export const QuestionList = forwardRef<HTMLElement, QuestionListProps>(function QuestionList(
  {
    questions,
    layout = "lines",
    multiple = true,
    value,
    defaultValue,
    onValueChange,
    headingLevel,
    linkable = layout !== "open",
    locale = "en-US",
    labels: ownLabels,
    className,
    children,
    ...props
  },
  ref,
) {
  const { hash, arrive } = useAddressed();
  const shown =
    children ??
    questions?.map((question) => <QuestionItem key={question.id} question={question} />);
  const alone = isOne(shown);
  const list = useMemo<List>(
    () => ({
      layout,
      alone,
      headingLevel,
      linkable,
      locale,
      labels: { ...englishLabels, ...ownLabels },
      hash,
      arrive,
    }),
    [layout, alone, headingLevel, linkable, locale, ownLabels, hash, arrive],
  );
  const root = {
    ...props,
    "data-slot": "question-list",
    "data-layout": layout,
    className: cn("min-w-0", lists[layout], className),
    children: <ListContext.Provider value={list}>{shown}</ListContext.Provider>,
  };
  if (layout === "open") return <Plain ref={ref} {...root} />;
  return (
    <Accordion<string>
      ref={ref as ForwardedRef<HTMLDivElement>}
      multiple={multiple}
      value={value as string[] | undefined}
      defaultValue={defaultValue as string[] | undefined}
      onValueChange={onValueChange}
      {...root}
    />
  );
});
