import { CourseOutline } from "glowyx-ui";

export default function CourseOutlineBasic() {
  return (
    <CourseOutline
      className="max-w-sm"
      current="centring"
      chapters={[
        {
          id: "clay",
          title: "Clay and wheel",
          lessons: [
            {
              id: "tools",
              title: "Your tools",
              href: "#tools",
              kind: "text",
              minutes: 4,
              status: "done",
            },
            {
              id: "wedging",
              title: "Wedging",
              href: "#wedging",
              kind: "video",
              minutes: 8,
              status: "done",
            },
            {
              id: "centring",
              title: "Centring",
              href: "#centring",
              kind: "video",
              minutes: 14,
              status: "started",
              progress: 0.35,
            },
            {
              id: "first-bowl",
              title: "Your first bowl",
              href: "#first-bowl",
              kind: "task",
              minutes: 40,
            },
          ],
        },
        {
          id: "glazes",
          title: "Glazes",
          lessons: [
            { id: "ash", title: "Ash and oxide", href: "#ash", kind: "video", minutes: 18 },
            {
              id: "recipes",
              title: "Reading a recipe",
              href: "#recipes",
              kind: "text",
              minutes: 6,
            },
            {
              id: "glaze-quiz",
              title: "What melts when?",
              href: "#glaze-quiz",
              kind: "quiz",
              minutes: 5,
            },
          ],
        },
        {
          id: "kiln",
          title: "In the kiln",
          lessons: [
            {
              id: "bisque",
              title: "The first firing",
              href: "#bisque",
              kind: "video",
              minutes: 22,
            },
            { id: "cones", title: "Cones and curves", href: "#cones", kind: "text", minutes: 9 },
          ],
        },
      ]}
    />
  );
}
