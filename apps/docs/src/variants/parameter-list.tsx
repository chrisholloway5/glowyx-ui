import { ParameterList } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type parameterList from "../content/items/parameter-list.ts";

const facts = {
  name: "align",
  type: '"start" | "end"',
  default: '"start"',
  description: "Where the words begin.",
};

const states = {
  plain: facts,
  required: { ...facts, default: undefined, required: true },
  deprecated: { ...facts, deprecated: "Use side." },
  nested: { ...facts, type: "object", default: undefined, fields: [{ name: "x", type: "number" }] },
};

export default function ParameterListVariant({
  layout,
  size,
  state,
}: CombinationOf<typeof parameterList>) {
  return (
    <div className="w-[42rem] max-w-full">
      <ParameterList layout={layout} size={size} openDepth={1} items={[states[state]]} />
    </div>
  );
}
