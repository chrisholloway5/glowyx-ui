import { findText } from "./find-text.js";

/** What the sums need to know of a lesson. */
export interface OutlineLesson {
  id: string;
  title: string;
  minutes?: number | undefined;
  status?: "new" | "started" | "done" | undefined;
  progress?: number | undefined;
}

export interface OutlineChapter<Lesson> {
  id: string;
  title: string;
  lessons: readonly Lesson[];
}

/** What people have ticked and unticked themselves, by the id of the lesson. */
export type LessonMarks = Readonly<Record<string, boolean>>;

/** How far a lesson is, from 0 to 1. What somebody has marked by hand counts more than what was watched. */
export function lessonShare(lesson: OutlineLesson, marks: LessonMarks): number {
  const { id, status, progress = 0 } = lesson;
  const isDone = marks[id] ?? status === "done";
  if (isDone) return 1;
  // Somebody has taken the mark away: it is to be done again, from the start if it was watched to the end.
  const share = status === "started" && Number.isFinite(progress) ? progress : 0;
  return Math.min(0.99, Math.max(0, share));
}

export interface OutlineSum {
  lessons: number;
  done: number;
  /** Whether anything has been begun. */
  isBegun: boolean;
  /** The minutes that are left, and `null` when no lesson says how long it is. */
  minutesLeft: number | null;
}

/** What is left of a chapter or of several. */
export function outlineSum(lessons: readonly OutlineLesson[], marks: LessonMarks): OutlineSum {
  let done = 0;
  let isBegun = false;
  let minutesLeft: number | null = null;
  for (const lesson of lessons) {
    const share = lessonShare(lesson, marks);
    if (share === 1) done++;
    if (share > 0 || lesson.status === "started") isBegun = true;
    const { minutes } = lesson;
    if (minutes !== undefined && minutes > 0 && Number.isFinite(minutes)) {
      minutesLeft = (minutesLeft ?? 0) + minutes * (1 - share);
    }
  }
  return { lessons: lessons.length, done, isBegun, minutesLeft };
}

/** The chapters with the lessons that have every word of the query. A chapter that has them itself stays whole. */
export function searchOutline<
  Lesson extends OutlineLesson,
  Chapter extends OutlineChapter<Lesson> & { lessons: readonly Lesson[] },
>(chapters: readonly Chapter[], query: string, locale?: string): readonly Chapter[] {
  const words = query.split(/\s+/).filter(Boolean);
  if (words.length === 0) return chapters;
  const has = (text: string) =>
    words.every((word) => findText(text, [word], { limit: 1, locale }).length > 0);
  return chapters.flatMap((chapter) => {
    if (has(chapter.title)) return [chapter];
    const lessons = chapter.lessons.filter(({ title }) => has(title));
    return lessons.length > 0 ? [{ ...chapter, lessons }] : [];
  });
}

/** The chapter to open at the start: the one with the current lesson, else the first with something left to do. */
export function chapterToOpen(
  chapters: readonly OutlineChapter<OutlineLesson>[],
  current: string | undefined,
  marks: LessonMarks,
): string | undefined {
  const here = chapters.find(({ lessons }) => lessons.some(({ id }) => id === current));
  const next = chapters.find(({ lessons }) => lessons.some((one) => lessonShare(one, marks) < 1));
  return (here ?? next ?? chapters[0])?.id;
}
