import { CourseOutline, type CourseOutlineChapter, type CourseOutlineProps } from "glowyx-ui";

const chapters: CourseOutlineChapter[] = [
  {
    id: "clay",
    title: "Clay",
    lessons: [
      { id: "wedge", title: "Wedging", href: "#wedge", kind: "video", minutes: 8, status: "done" },
      { id: "centre", title: "Centring", href: "#centre", kind: "video", minutes: 12 },
    ],
  },
  {
    id: "glaze",
    title: "Donaudampfschifffahrtsgesellschaftskapitänsmütze",
    lessons: [
      {
        id: "ash",
        title: "Oberflächenbeschichtungszusammensetzung",
        href: "#ash",
        kind: "text",
        minutes: 75,
        status: "started",
        progress: 0.4,
        preview: true,
      },
      { id: "kiln", title: "The kiln", kind: "quiz", locked: "After the first firing" },
    ],
  },
];

const Made = ({ width = 360, ...props }: Partial<CourseOutlineProps> & { width?: number }) => (
  <div style={{ width, padding: 8 }}>
    <CourseOutline locale="en-GB" chapters={chapters} {...props} />
  </div>
);

export const Marks = () => <Made markable search defaultOpen={["clay", "glaze"]} />;

export const Narrow = () => <Made width={220} markable defaultOpen={["clay", "glaze"]} />;
