"use client";

import { cn } from "cn";
import {
  CheckIcon,
  FileTextIcon,
  ListChecksIcon,
  LockIcon,
  PencilIcon,
  PlayIcon,
  RadioIcon,
} from "lucide-react";
import {
  forwardRef,
  memo,
  type ReactElement,
  type ReactNode,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  chapterToOpen,
  type LessonMarks,
  lessonShare,
  outlineSum,
  searchOutline,
} from "../../lib/course-outline-sums.js";
import { formatDuration } from "../../lib/duration-format.js";
import { epochOf, type InstantLike } from "../../lib/time-zone.js";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  type AccordionTriggerProps,
} from "./accordion.js";
import { Badge } from "./badge.js";
import { Checkbox } from "./checkbox.js";
import { LinkArea, LinkOverlay } from "./link-overlay.js";
import { LocalTime } from "./local-time.js";
import { SearchField } from "./search-field.js";
import { SearchHighlight } from "./search-highlight.js";

export type CourseOutlineLessonKind = "video" | "text" | "quiz" | "task" | "live";

export interface CourseOutlineLesson {
  id: string;
  title: string;
  /** Where it is. Without it the lesson is only listed. */
  href?: string | undefined;
  kind: CourseOutlineLessonKind;
  /** How long it takes. */
  minutes?: number | undefined;
  /** What your app has seen of it. Default `"new"`. */
  status?: "new" | "started" | "done" | undefined;
  /** How much of a started one was watched, from 0 to 1. */
  progress?: number | undefined;
  /** Marks one that is free to look at before buying. */
  preview?: boolean | undefined;
  /** It can't be opened yet. A text says why, such as "After the first quiz". */
  locked?: boolean | string | undefined;
  /** When a live one begins, as a moment. It is shown until the lesson is over. */
  startsAt?: InstantLike | undefined;
}

export interface CourseOutlineChapter {
  id: string;
  title: string;
  lessons: readonly CourseOutlineLesson[];
}

export interface CourseOutlineLabels {
  /** The name of the navigation. Default "Course content". */
  name: string;
  /** Default Video, Reading, Quiz, Exercise and Live. */
  kinds: Record<CourseOutlineLessonKind, string>;
  /** Default `(count) => "6 lessons"`. */
  lessons: (count: number) => string;
  /** Default `(done, count) => "2 of 6 done"`. */
  count: (done: number, count: number) => string;
  /** Default `(time) => "18 min left"`. */
  left: (time: string) => string;
  /** For a chapter without anything left. Default "All done". */
  allDone: string;
  /** Default "Done". */
  done: string;
  /** Without a percentage when nobody knows how far. Default `(percent) => "Started, 40%"`. */
  started: (percent?: string) => string;
  /** Default "Locked". */
  locked: string;
  /** Default "Preview". */
  preview: string;
  /** While a live lesson is on. Default "Live now". */
  liveNow: string;
  /** Names the box of a lesson. Default `(title) => "Mark “The kiln” as done"`. */
  mark: (title: string) => string;
  /** Default "Search lessons". */
  search: string;
  /** Said when somebody has searched. Default `(count) => "3 lessons found"`. */
  found: (count: number) => string;
  /** Default `(query) => "No lesson has “glass”."`. */
  none: (query: string) => string;
}

const english: CourseOutlineLabels = {
  name: "Course content",
  kinds: { video: "Video", text: "Reading", quiz: "Quiz", task: "Exercise", live: "Live" },
  lessons: (count) => (count === 1 ? "1 lesson" : `${count} lessons`),
  count: (done, count) => `${done} of ${count} done`,
  left: (time) => `${time} left`,
  allDone: "All done",
  done: "Done",
  started: (percent) => (percent ? `Started, ${percent}` : "Started"),
  locked: "Locked",
  preview: "Preview",
  liveNow: "Live now",
  mark: (title) => `Mark “${title}” as done`,
  search: "Search lessons",
  found: (count) => (count === 1 ? "1 lesson found" : `${count} lessons found`),
  none: (query) => `No lesson has “${query}”.`,
};

export interface CourseOutlineOwnProps {
  chapters: readonly CourseOutlineChapter[];
  /** The id of the lesson that is open on the page. Its chapter opens too. */
  current?: string | undefined;
  /** The ids of the open chapters, when you keep them yourself. */
  open?: readonly string[] | undefined;
  /** Those that are open at the start. Default: the one with the current lesson, else the first with something left to do. */
  defaultOpen?: readonly string[] | undefined;
  /** Runs when chapters open or close, but not for a search. */
  onOpenChange?: ((open: readonly string[]) => void) | undefined;
  /** Gives each lesson a box to tick. Default `false`. */
  markable?: boolean | undefined;
  /** What people have ticked and unticked, by the id of the lesson, when you keep it yourself. It counts more than `status`. */
  marks?: LessonMarks | undefined;
  /** The marks at the start. Default none. */
  defaultMarks?: LessonMarks | undefined;
  /** Runs when somebody ticks or unticks a lesson, with all marks and with that one. */
  onMarksChange?:
    | ((marks: LessonMarks, details: { id: string; done: boolean }) => void)
    | undefined;
  /** Shows a field to search, for a long course. Default `false`. */
  search?: boolean | undefined;
  /** Your router's link for a lesson: `(lesson) => <NextLink href={lesson.href} />`. With `null` it is only listed. */
  renderLink?: ((lesson: CourseOutlineLesson) => ReactElement | null) | undefined;
  /** The size of the text. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** How much room each lesson has. Under a finger there is always enough. Default `"comfortable"`. */
  density?: "comfortable" | "compact" | undefined;
  /** The level of the chapters' headings. Default `3`. */
  headingLevel?: AccordionTriggerProps["headingLevel"] | undefined;
  /** The language of times. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** The time on the server, for live lessons in its HTML. */
  now?: InstantLike | undefined;
  /** The words, for another language. */
  labels?: Partial<CourseOutlineLabels> | undefined;
}

export type CourseOutlineProps = CourseOutlineOwnProps &
  Omit<PartProps<"nav">, keyof CourseOutlineOwnProps | "children">;

const icons = {
  video: PlayIcon,
  text: FileTextIcon,
  quiz: ListChecksIcon,
  task: PencilIcon,
  live: RadioIcon,
};

/** A circle that is empty, partly filled, or full with a tick. A lock for what can't be opened. */
function StateMark({
  share,
  isBegun,
  isLocked,
}: {
  share: number;
  isBegun: boolean;
  isLocked: boolean;
}) {
  const frame = "flex size-4 shrink-0 items-center justify-center";
  if (isLocked) {
    return (
      <span aria-hidden="true" data-slot="course-outline-mark" className={frame}>
        <LockIcon data-slot="course-outline-icon" className="size-3.5 text-muted-foreground" />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      data-slot="course-outline-mark"
      className={cn(
        frame,
        "rounded-full border [print-color-adjust:exact]",
        share === 1
          ? "border-success bg-success text-success-foreground forced-colors:border-[Highlight] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
          : "border-input",
      )}
    >
      {share === 1 ? (
        <CheckIcon data-slot="course-outline-icon" className="size-3" strokeWidth={3} />
      ) : isBegun ? (
        <span
          data-slot="course-outline-part"
          style={{
            // A little of it is always to be seen.
            backgroundImage: `conic-gradient(currentColor ${Math.max(0.1, share) * 360}deg, transparent 0)`,
          }}
          className="size-2.5 rounded-full text-primary [print-color-adjust:exact] forced-colors:text-[Highlight] forced-colors:forced-color-adjust-none"
        />
      ) : null}
    </span>
  );
}

interface ChaptersProps
  extends Required<Pick<CourseOutlineOwnProps, "markable" | "size" | "density">>,
    Pick<CourseOutlineOwnProps, "chapters" | "current" | "renderLink" | "headingLevel"> {
  /** What a search has left of the chapters, or all of them. */
  shown: readonly CourseOutlineChapter[];
  isSearching: boolean;
  query: string;
  marks: LessonMarks;
  setMarks: SetState<LessonMarks, [{ id: string; done: boolean }]>;
  open: readonly string[];
  setOpen: SetState<readonly string[]>;
  shut: readonly string[];
  setShut: SetState<readonly string[]>;
  locale: Intl.LocalesArgument | undefined;
  ownLocale: Intl.LocalesArgument | undefined;
  clock: number | null;
  words: CourseOutlineLabels;
}
type SetState<T, Details extends unknown[] = []> = (
  next: T | ((last: T) => T),
  ...details: Details
) => void;

/** Apart from the field, so that a letter typed there doesn't wait for hundreds of lessons. */
const Chapters = memo(function Chapters({
  chapters,
  shown,
  isSearching,
  query,
  marks,
  setMarks,
  open,
  setOpen,
  shut,
  setShut,
  current,
  markable,
  renderLink,
  size,
  density,
  headingLevel,
  locale,
  ownLocale,
  clock,
  words,
}: ChaptersProps) {
  const ids = shown.map(({ id }) => id);
  const lessons = chapters.flatMap((chapter) => chapter.lessons);
  const isFollowed = markable || outlineSum(lessons, marks).isBegun;
  const time = (minutes: number) =>
    // Three tenths of ten are a little more than three for a computer, and would be rounded up to four.
    formatDuration(Math.round(minutes * 1000) / 1000, {
      unit: "minute",
      units: ["hour", "minute"],
      style: "short",
      round: "up",
      locale,
    });
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  const isSmall = size === "sm";
  const quiet = cn("text-muted-foreground", isSmall ? "text-[0.6875rem]/4" : "text-xs");

  const lessonRow = (lesson: CourseOutlineLesson) => {
    const { id, title, href, kind, minutes, locked, startsAt } = lesson;
    const share = lessonShare(lesson, marks);
    const isBegun = share < 1 && (share > 0 || lesson.status === "started");
    const isLocked = Boolean(locked);
    const link = isLocked ? null : renderLink?.(lesson);
    const isLinked = !isLocked && (renderLink ? Boolean(link) : href !== undefined);
    const isCurrent = id === current;
    const Icon = icons[kind];
    // Before anything has begun there is no state to show, so the kind of the lesson stands first.
    const icon = (
      <Icon
        aria-hidden="true"
        data-slot="course-outline-icon"
        className="mx-px size-3.5 text-muted-foreground"
      />
    );
    const start = startsAt == null ? Number.NaN : epochOf(startsAt);
    const isOver = clock !== null && clock > start + (minutes ?? 60) * 60_000;
    const isOn = clock !== null && clock >= start && !isOver;
    let note: ReactNode = typeof locked === "string" ? locked : null;
    if (note === null && !Number.isNaN(start) && !isOver) {
      note = isOn ? (
        <span data-slot="course-outline-now" className="font-medium text-foreground">
          {words.liveNow}
        </span>
      ) : (
        <LocalTime
          value={startsAt}
          locale={ownLocale}
          parts={{
            weekday: "short",
            day: "numeric",
            month: "short",
            hour: "numeric",
            minute: "2-digit",
          }}
        />
      );
    }
    const state = isLocked
      ? words.locked
      : share === 1
        ? words.done
        : isBegun
          ? words.started(share > 0 ? percent.format(share) : undefined)
          : null;
    return (
      <LinkArea
        key={id}
        render={<li />}
        data-slot="course-outline-lesson"
        data-state={share === 1 ? "done" : isBegun ? "started" : "new"}
        data-current={isCurrent ? "" : undefined}
        data-locked={isLocked ? "" : undefined}
        className={cn(
          "flex min-w-0 flex-wrap items-start gap-x-2.5 rounded-sm px-2 text-foreground outline-offset-[-3px] has-[[data-slot=link-overlay]:focus-visible]:outline-offset-[-3px]",
          "before:pointer-events-none before:absolute before:inset-y-[25%] before:start-0 before:w-0.5 before:rounded-full before:bg-primary before:opacity-0 data-current:before:opacity-100",
          "data-current:bg-primary/10 forced-colors:data-current:outline-2 forced-colors:data-current:outline-[Highlight]",
          isLinked && "hover:bg-muted data-current:hover:bg-primary/15",
          density === "compact" ? "py-1" : "py-2",
          "pointer-coarse:py-3",
          isSmall ? "text-[0.8125rem]/5" : "text-sm/5",
        )}
      >
        <span data-slot="course-outline-lead" className="flex h-5 shrink-0 items-center">
          {markable && !isLocked ? (
            <Checkbox
              // Easier to hit than it is large.
              className="after:absolute after:-inset-2 relative"
              checked={share === 1}
              aria-label={words.mark(title)}
              onCheckedChange={(done) => setMarks((all) => ({ ...all, [id]: done }), { id, done })}
            />
          ) : isFollowed || isLocked ? (
            <StateMark {...{ share, isBegun, isLocked }} />
          ) : (
            icon
          )}
        </span>
        <span data-slot="course-outline-text" className="flex min-w-0 flex-[1_1_8rem] flex-col">
          <LinkOverlay
            aria-current={isCurrent ? "page" : undefined}
            className={cn("wrap-anywhere", isCurrent && "font-medium")}
            {...(link ? { render: link } : isLinked ? { href } : {})}
          >
            <SearchHighlight query={query}>{title}</SearchHighlight>
          </LinkOverlay>
          {note !== null && (
            <span data-slot="course-outline-note" className={quiet}>
              {note}
            </span>
          )}
          {/* With a box, the box says whether it is done. */}
          {state && !(markable && share === 1 && !isLocked) && (
            <span data-slot="course-outline-state" className="sr-only" suppressHydrationWarning>
              {state}
            </span>
          )}
        </span>
        <span
          data-slot="course-outline-end"
          className={cn("ms-auto flex min-h-5 items-center gap-1.5 tabular-nums", quiet)}
        >
          {lesson.preview && (
            <Badge variant="secondary" data-slot="course-outline-preview">
              {words.preview}
            </Badge>
          )}
          {(isFollowed || isLocked) && icon}
          <span data-slot="course-outline-kind" className="sr-only">
            {words.kinds[kind]}
          </span>
          {minutes !== undefined && minutes > 0 && (
            <span data-slot="course-outline-minutes" suppressHydrationWarning>
              {share > 0 && share < 1 ? words.left(time(minutes * (1 - share))) : time(minutes)}
            </span>
          )}
        </span>
      </LinkArea>
    );
  };

  return (
    <Accordion
      multiple
      render={<ol />}
      role="list"
      data-slot="course-outline-chapters"
      className="m-0 list-none p-0"
      value={isSearching ? ids.filter((id) => !shut.includes(id)) : [...open]}
      onValueChange={(next: string[]) => {
        if (isSearching) setShut(ids.filter((id) => !next.includes(id)));
        else setOpen(next);
      }}
    >
      {shown.map((chapter) => {
        // The sums are those of the whole chapter, whatever a search has left of it.
        const all = chapters.find(({ id }) => id === chapter.id)?.lessons ?? [];
        const sum = outlineSum(all, marks);
        const isDone = sum.done === sum.lessons && sum.lessons > 0;
        const left = sum.minutesLeft === null ? null : time(sum.minutesLeft);
        const count = sum.isBegun ? words.count(sum.done, sum.lessons) : words.lessons(sum.lessons);
        return (
          <AccordionItem
            key={chapter.id}
            value={chapter.id}
            render={<li />}
            data-slot="course-outline-chapter"
            data-state={isDone ? "done" : sum.isBegun ? "started" : "new"}
          >
            <AccordionTrigger
              headingLevel={headingLevel}
              className={cn("min-w-0", density === "compact" ? "py-2.5" : "py-3.5")}
            >
              <span data-slot="course-outline-head" className="flex min-w-0 flex-1 flex-col gap-1">
                <span
                  data-slot="course-outline-title"
                  className={isSmall ? "text-[0.8125rem]/5" : "text-sm/5"}
                >
                  <SearchHighlight query={query}>{chapter.title}</SearchHighlight>
                </span>
                <span
                  data-slot="course-outline-sum"
                  className={cn("font-normal tabular-nums", quiet)}
                  suppressHydrationWarning
                >
                  {isDone
                    ? words.allDone
                    : [count, left && (sum.isBegun ? words.left(left) : left)]
                        .filter(Boolean)
                        .join(" · ")}
                </span>
                {isFollowed && (
                  <span
                    aria-hidden="true"
                    data-slot="course-outline-line"
                    className="mt-1 h-0.5 overflow-hidden rounded-full bg-muted [print-color-adjust:exact] forced-colors:bg-[GrayText]"
                  >
                    <span
                      data-slot="course-outline-fill"
                      style={{ width: `${(sum.done / Math.max(1, sum.lessons)) * 100}%` }}
                      className={cn(
                        "block h-full rounded-full transition-[width] duration-300 [print-color-adjust:exact] motion-reduce:transition-none forced-colors:bg-[Highlight]",
                        isDone ? "bg-success" : "bg-primary",
                      )}
                    />
                  </span>
                )}
              </span>
            </AccordionTrigger>
            <AccordionContent>
              <ol
                // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without marks for no list
                role="list"
                data-slot="course-outline-lessons"
                className="m-0 flex list-none flex-col gap-0.5 p-0"
              >
                {chapter.lessons.map(lessonRow)}
              </ol>
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
});

/** The chapters of a course and their lessons: how long each takes, and what is left to do. */
export const CourseOutline = forwardRef<HTMLElement, CourseOutlineProps>(function CourseOutline(
  {
    chapters,
    current,
    open: openProp,
    defaultOpen,
    onOpenChange,
    markable = false,
    marks: marksProp,
    defaultMarks = {},
    onMarksChange,
    search = false,
    renderLink,
    size = "md",
    density = "comfortable",
    headingLevel,
    locale: ownLocale,
    now: serverNow,
    labels,
    ...props
  },
  ref,
) {
  const locale = useFormatLocale(ownLocale);
  const words: CourseOutlineLabels = useMemo(() => {
    const given = Object.entries(labels ?? {}).filter(([, word]) => word !== undefined);
    return { ...english, ...Object.fromEntries(given) };
  }, [labels]);
  const isLive = chapters.some(({ lessons }) => lessons.some(({ startsAt }) => startsAt != null));
  const clock = useNow({ every: "minute", now: serverNow, paused: !isLive });

  const [marks, setMarks] = useControllableState<LessonMarks, [{ id: string; done: boolean }]>({
    value: marksProp,
    defaultValue: defaultMarks,
    onValueChange: onMarksChange,
    name: "marks",
  });
  const [open, setOpen] = useControllableState<readonly string[]>({
    value: openProp,
    defaultValue: () => {
      const first = chapterToOpen(chapters, current, marksProp ?? defaultMarks);
      return defaultOpen ?? (first === undefined ? [] : [first]);
    },
    onValueChange: onOpenChange,
    name: "open",
  });
  const here = chapters.find(({ lessons }) => lessons.some(({ id }) => id === current))?.id;
  /** The chapters are on their way, and nobody has said which ones to open. */
  const isLate = chapters.length === 0 && defaultOpen === undefined && openProp === undefined;
  const isWaiting = useRef(isLate);
  /** The lesson whose chapter has been opened for it. */
  const arrived = useRef(isLate ? undefined : current);
  useEffect(() => {
    let next = arrived.current === current ? undefined : here;
    if (isWaiting.current && chapters.length > 0) {
      isWaiting.current = false;
      next = chapterToOpen(chapters, current, marks);
    }
    if (here !== undefined || current === undefined) arrived.current = current;
    if (next !== undefined)
      setOpen((all) => (all.includes(next as string) ? all : [...all, next as string]));
  }, [chapters, current, here, marks, setOpen]);

  const [query, setQuery] = useState("");
  /** What somebody has closed of the chapters that a search has opened. */
  const [shut, setShut] = useState<readonly string[]>([]);
  // The list may take its time, the field may not.
  const asked = useDeferredValue(query);
  const isSearching = search && asked.trim() !== "";
  const shown = useMemo(
    () =>
      isSearching
        ? searchOutline(chapters, asked, typeof locale === "string" ? locale : undefined)
        : chapters,
    [isSearching, chapters, asked, locale],
  );
  const found = shown.reduce((count, { lessons }) => count + lessons.length, 0);

  return usePart(
    "nav",
    "course-outline",
    "flex w-full min-w-0 flex-col gap-2 text-foreground",
    {
      "aria-label": words.name,
      ...props,
      children: (
        <>
          {search && (
            <SearchField
              size={size}
              aria-label={words.search}
              placeholder={words.search}
              value={query}
              resultText={isSearching ? words.found(found) : ""}
              onValueChange={(next) => {
                setQuery(next);
                setShut((all) => (all.length > 0 ? [] : all));
              }}
            />
          )}
          {isSearching && found === 0 && (
            <p data-slot="course-outline-none" className="m-0 py-3 text-muted-foreground text-sm">
              {words.none(asked.trim())}
            </p>
          )}
          <Chapters
            {...{ chapters, shown, isSearching, marks, setMarks, open, setOpen, shut, setShut }}
            {...{
              current,
              markable,
              renderLink,
              size,
              density,
              headingLevel,
              locale,
              clock,
              words,
            }}
            query={isSearching ? asked : ""}
            ownLocale={ownLocale}
          />
        </>
      ),
    },
    ref,
    { "data-size": size, "data-density": density },
  );
});
