import { ModelPicker, ModelPickerContent, ModelPickerTrigger } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type modelPicker from "../content/items/model-picker.ts";

const models = [{ id: "nova-3", name: "Nova 3" }];

export default function ModelPickerVariant({
  variant,
  size,
  state,
}: CombinationOf<typeof modelPicker>) {
  return (
    <ModelPicker
      models={state === "loading" ? [] : models}
      defaultValue="nova-3"
      loading={state === "loading"}
      disabled={state === "disabled"}
    >
      <ModelPickerTrigger variant={variant} size={size} />
      <ModelPickerContent />
    </ModelPicker>
  );
}
