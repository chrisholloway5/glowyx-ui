import { ModelPicker, ModelPickerContent, ModelPickerTrigger } from "glowyx-ui";

const models = [
  { id: "nova-3", name: "Nova 3", description: "For most questions" },
  {
    id: "harbour-large",
    name: "Harbour Large",
    description: "Hard problems, step by step",
    disabled: true,
    disabledReason: "Needs the Team plan",
  },
  {
    id: "atlas",
    name: "Atlas",
    description: "Long documents and tables",
    disabled: true,
    disabledReason: "Can't read the picture in this chat",
  },
];

export default function ModelPickerUnavailable() {
  return (
    // The chat was begun with a model that is gone since.
    <ModelPicker models={models} defaultValue="nova-2">
      <ModelPickerTrigger variant="outline" />
      <ModelPickerContent />
    </ModelPicker>
  );
}
