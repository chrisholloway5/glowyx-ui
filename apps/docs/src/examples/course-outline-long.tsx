import { CourseOutline, type CourseOutlineChapter } from "glowyx-ui";

const words = [
  ["At the market", ["Fruit and weights", "How much is it?", "Changing your mind"]],
  ["On the train", ["Buying a ticket", "Which platform?", "Sorry, is this seat free?"]],
  ["At the doctor", ["Where does it hurt?", "Since when?", "Three times a day"]],
  ["With friends", ["Making a plan", "Being late", "A toast to somebody"]],
] as const;

const chapters: CourseOutlineChapter[] = words.map(([title, lessons], at) => ({
  id: title,
  title: `${at + 1}. ${title}`,
  lessons: [
    ...lessons.map((name) => ({
      id: name,
      title: name,
      href: `#${at + 1}`,
      kind: "video" as const,
      minutes: 6,
      status: at === 0 ? ("done" as const) : undefined,
    })),
    {
      id: `${title} live`,
      title: "Talk with a teacher",
      href: `#live-${at + 1}`,
      kind: "live" as const,
      minutes: 45,
      startsAt: `2030-12-${10 + at * 7}T17:00:00Z`,
    },
  ],
}));

export default function CourseOutlineLong() {
  return (
    <CourseOutline
      className="max-w-sm"
      size="sm"
      search
      locale="en-GB"
      current="Which platform?"
      chapters={chapters}
    />
  );
}
