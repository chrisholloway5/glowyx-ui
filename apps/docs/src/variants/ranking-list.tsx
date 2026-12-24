import { Field, FieldLabel, RankingList } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type rankingList from "../content/items/ranking-list.ts";

const items = [
  { value: "price", label: "Price" },
  { value: "quality", label: "Quality" },
  { value: "service", label: "Service" },
];

export default function RankingListVariant({
  mode,
  controls,
  size,
  state,
}: CombinationOf<typeof rankingList>) {
  const few = mode === "top few";
  const empty = state === "unanswered" || state === "invalid";
  return (
    <Field invalid={state === "invalid"} className="w-72 max-w-full">
      <FieldLabel>What matters most?</FieldLabel>
      <RankingList
        items={items}
        max={few ? 2 : undefined}
        controls={controls}
        size={size}
        defaultValue={empty ? null : few ? ["quality"] : ["quality", "price", "service"]}
        disabled={state === "disabled"}
        readOnly={state === "read-only"}
        locale="en-US"
      />
    </Field>
  );
}
