import type { CourseOutlineOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<CourseOutlineOwnProps> = {
  chapters: {
    type: "CourseOutlineChapter[]",
    description:
      "Each { id, title, lessons }, and each lesson { id, title, kind, href?, minutes?, status?, progress?, preview?, locked?, startsAt? }. The kind is “video”, “text”, “quiz”, “task” or “live”, the status “new”, “started” or “done”.",
  },
  current: {
    type: "string",
    description: "The id of the lesson that is open on the page. Its chapter opens too.",
  },
  open: {
    type: "string[]",
    description: "The ids of the open chapters, when you keep them yourself.",
  },
  defaultOpen: {
    type: "string[]",
    description:
      "Those that are open at the start. Without it, the one with the current lesson, else the first with something left to do.",
  },
  onOpenChange: {
    type: "(open: string[]) => void",
    description: "Runs when chapters open or close, but not for a search.",
  },
  markable: {
    type: "boolean",
    default: "false",
    description: "Gives each lesson a box to tick.",
  },
  marks: {
    type: "Record<string, boolean>",
    description:
      "What people have ticked and unticked, by the id of the lesson, when you keep it yourself. It counts more than status.",
  },
  defaultMarks: { type: "Record<string, boolean>", description: "The marks at the start." },
  onMarksChange: {
    type: "(marks, details: { id: string, done: boolean }) => void",
    description: "Runs when somebody ticks or unticks a lesson, with all marks and with that one.",
  },
  search: {
    type: "boolean",
    default: "false",
    description: "Shows a field to search, for a long course.",
  },
  renderLink: {
    type: "(lesson: CourseOutlineLesson) => ReactElement | null",
    description:
      "Your router's link for a lesson, or null to only list it. Without renderLink, a link to its href.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The size of the text." },
  density: {
    type: '"comfortable" | "compact"',
    default: '"comfortable"',
    description: "How much room each lesson has. Under a finger there is always enough.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the chapters' headings.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of times. Without it, the reader's own.",
  },
  now: {
    type: "string | number | Date",
    description: "The time on the server, for live lessons in its HTML.",
  },
  labels: { type: "Partial<CourseOutlineLabels>", description: "The words, for another language." },
};

export default {
  kind: "component",
  id: "course-outline",
  title: "Course Outline",
  description: "The chapters and lessons of a course, how long they take and what is left.",
  category: "navigation",
  keywords: [
    "curriculum",
    "syllabus",
    "lessons",
    "chapters",
    "e-learning",
    "lms",
    "course content",
  ],
  imports: ["CourseOutline"],
  usage:
    '<CourseOutline\n  current="wedging"\n  chapters={[\n    {\n      id: "clay",\n      title: "Clay",\n      lessons: [{ id: "wedging", title: "Wedging", href: "/wedging", kind: "video", minutes: 8 }],\n    },\n  ]}\n/>',
  examples: [
    "course-outline-basic",
    "course-outline-marks",
    "course-outline-sales",
    "course-outline-long",
  ],
  exampleTitles: {
    "course-outline-marks": "Ticked by hand",
    "course-outline-sales": "Before buying, with free previews",
    "course-outline-long": "A long course to search",
  },
  notes: [
    {
      id: "left",
      title: "What is left",
      text: "Once something has begun, the sums count what is left: a lesson of 20 minutes that is watched by half counts for 10. `status` and `progress` come from your app. A chapter in which nothing has begun says how many lessons it has and how long they take together.",
    },
    {
      id: "hand",
      title: "The hand wins",
      text: "With `markable`, what somebody ticks or unticks counts more than what was watched. Keep the marks apart from the status, so that a video that ends later doesn't tick again what somebody has unticked.",
    },
    {
      id: "live",
      title: "Live lessons",
      text: "`startsAt` is a moment, such as `2026-12-24T17:00:00Z`. It is shown by the reader's clock until the lesson begins, then as “Live now”, and goes away once its `minutes` are over, or an hour without them. Pass `now` from a server, so that its HTML has that right as well.",
    },
    {
      id: "locks",
      title: "Locks are only a sign",
      text: "A locked lesson has no link, but its address is in your data. Let your server decide who may open it.",
    },
  ],
  props: [
    {
      component: "CourseOutline",
      rows,
      inherits: {
        text: "It takes the props of",
        label: "a nav",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/nav",
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md"],
      density: ["comfortable", "compact"],
      state: ["new", "started", "done", "locked"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Moves between the chapters, the boxes and the lessons." },
    { keys: "Enter or Space", action: "Opens and closes a chapter, and ticks a box." },
    { keys: "Enter", action: "Opens a lesson." },
    { keys: "Escape", action: "In the search field, clears it." },
  ],
  accessibility:
    "A navigation with a list of chapters, each a heading with a button, and a list of lessons in it. The current lesson has aria-current. Done, Started and Locked are read as words after the title, the kind of a lesson too, and each box is named after its lesson. A closed chapter stays in the page for the browser's own search. What a search has found is said once somebody stops typing.",
  motion:
    "Chapters open and close with a slide, and the line grows. With reduced motion both are at once.",
  size: {
    limit: 3900,
    why: "Chapters with sums, five kinds of lessons with their states, marks by hand, and a search in which typing doesn't wait for the list.",
  },
} as const satisfies Item;
