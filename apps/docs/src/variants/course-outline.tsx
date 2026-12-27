import { CourseOutline } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/course-outline.ts";

export default function CourseOutlineVariant({ size, density, state }: CombinationOf<typeof item>) {
  const status = state === "locked" ? undefined : state;
  return (
    <div className="w-72">
      <CourseOutline
        size={size}
        density={density}
        current={state === "started" ? "wedging" : undefined}
        chapters={[
          {
            id: "clay",
            title: "Clay and wheel",
            lessons: [
              {
                id: "wedging",
                title: "Wedging",
                href: "#wedging",
                kind: "video",
                minutes: 8,
                status,
                progress: 0.5,
                locked: state === "locked",
              },
              {
                id: "quiz",
                title: "What is slip?",
                href: "#quiz",
                kind: "quiz",
                minutes: 3,
                status: state === "done" ? "done" : undefined,
                locked: state === "locked" && "After the first lesson",
                preview: state === "new",
              },
            ],
          },
        ]}
      />
    </div>
  );
}
