import { ExamNavigator } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/exam-navigator.ts";

export default function ExamNavigatorVariant({ layout, size, state }: CombinationOf<typeof item>) {
  return (
    <div className="w-56">
      <ExamNavigator
        layout={layout}
        size={size}
        defaultValue={state === "current" ? "b" : "none"}
        items={["a", "b", "c", "d"].map((id) => ({
          id,
          status: state === "answered" ? "answered" : "open",
          flagged: state === "flagged",
        }))}
      />
    </div>
  );
}
