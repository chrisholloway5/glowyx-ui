"use client";

import { CourseOutline, type CourseOutlineChapter } from "glowyx-ui";
import { useState } from "react";

const chapters: CourseOutlineChapter[] = [
  {
    id: "basics",
    title: "Reading music",
    lessons: [
      { id: "lines", title: "Lines and spaces", kind: "video", minutes: 7, status: "done" },
      { id: "rhythm", title: "Counting out loud", kind: "video", minutes: 11, status: "done" },
      { id: "clap", title: "Clap these eight bars", kind: "task", minutes: 15 },
      { id: "keys", title: "Sharps, flats and keys", kind: "text", minutes: 8 },
    ],
  },
  {
    id: "hands",
    title: "Both hands",
    lessons: [
      { id: "posture", title: "How to sit", kind: "video", minutes: 5 },
      { id: "scales", title: "Two scales a day", kind: "task", minutes: 20 },
    ],
  },
];

export default function CourseOutlineMarks() {
  const [marks, setMarks] = useState<Readonly<Record<string, boolean>>>({ lines: true });
  return (
    <CourseOutline
      className="max-w-sm"
      markable
      chapters={chapters}
      marks={marks}
      onMarksChange={setMarks}
    />
  );
}
