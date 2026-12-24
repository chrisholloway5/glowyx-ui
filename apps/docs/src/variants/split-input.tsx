import { SplitInput } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type splitInput from "../content/items/split-input.ts";

const values = {
  "some left": { design: 45, build: 30 },
  "too much": { design: 50, build: 40, test: 25 },
  default: { design: 45, build: 30, test: 25 },
};

export default function SplitInputVariant({
  mode,
  size,
  control,
  showBar,
  state,
}: CombinationOf<typeof splitInput>) {
  return (
    <div className={control === "field" ? "w-64" : "w-120 max-w-full"}>
      <SplitInput
        aria-label="Hours"
        items={[
          { value: "design", label: "Design", locked: state === "locked line" },
          { value: "build", label: "Build" },
          { value: "test", label: "Test" },
        ]}
        mode={mode}
        defaultValue={state in values ? values[state as "default"] : values.default}
        size={size}
        control={control}
        showBar={showBar === "yes"}
        disabled={state === "disabled"}
        readOnly={state === "read-only"}
        locale="en-US"
      />
    </div>
  );
}
