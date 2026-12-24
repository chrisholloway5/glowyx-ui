import { type ModelSettingEntry, ModelSettings } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type modelSettings from "../content/items/model-settings.ts";

const entries: Record<ModelSettingEntry["type"], ModelSettingEntry> = {
  range: {
    id: "own",
    label: "Temperature",
    type: "range",
    min: 0,
    max: 2,
    step: 0.1,
    default: 1,
  },
  number: { id: "own", label: "Seed", type: "number", min: 0 },
  switch: { id: "own", label: "Search the web", type: "switch" },
  choice: {
    id: "own",
    label: "Effort",
    type: "choice",
    options: [
      { value: "low", label: "Low" },
      { value: "high", label: "High" },
    ],
    default: "high",
  },
  words: { id: "own", label: "Stop at", type: "words" },
};
const set = { range: 0.4, number: 7, switch: true, choice: "low", words: ["END"] };

export default function ModelSettingsVariant({
  type,
  state,
  size,
  layout,
}: CombinationOf<typeof modelSettings>) {
  const setting = entries[type];
  const unavailable = state === "unavailable" ? "Not with this model." : undefined;
  return (
    <ModelSettings
      layout={layout}
      size={size}
      disabled={state === "disabled"}
      settings={[
        { ...setting, unavailable },
        { ...setting, id: "second", label: "The next one", unavailable },
      ]}
      defaultValue={state === "set" ? { own: set[type], second: set[type] } : {}}
      className={layout === "grid" ? "w-[31rem] max-w-full" : "w-60 max-w-full"}
    />
  );
}
