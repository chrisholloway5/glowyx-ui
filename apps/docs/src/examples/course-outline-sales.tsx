import { CourseOutline } from "glowyx-ui";

export default function CourseOutlineSales() {
  return (
    <CourseOutline
      className="max-w-md"
      density="compact"
      labels={{ name: "What you will learn" }}
      chapters={[
        {
          id: "light",
          title: "Seeing light",
          lessons: [
            {
              id: "window",
              title: "A window is enough",
              href: "#window",
              kind: "video",
              minutes: 9,
              preview: true,
            },
            {
              id: "shadows",
              title: "Soft and hard shadows",
              kind: "video",
              minutes: 16,
              locked: true,
            },
            { id: "diary", title: "A week of light", kind: "task", minutes: 60, locked: true },
          ],
        },
        {
          id: "portraits",
          title: "Portraits",
          lessons: [
            {
              id: "talking",
              title: "Talking while you shoot",
              href: "#talking",
              kind: "text",
              minutes: 5,
              preview: true,
            },
            { id: "eyes", title: "Where the eyes go", kind: "video", minutes: 21, locked: true },
            {
              id: "critique",
              title: "Your pictures, together",
              kind: "live",
              minutes: 90,
              locked: "For everybody who has handed in three portraits",
            },
          ],
        },
      ]}
    />
  );
}
