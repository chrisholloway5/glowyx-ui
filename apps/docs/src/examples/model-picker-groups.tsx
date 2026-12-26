import { ModelPicker, ModelPickerContent, ModelPickerTrigger } from "glowyx-ui";

const models = [
  { id: "nova-3", name: "Nova 3", group: "Everyday", tags: ["Pictures"], contextSize: 200_000 },
  {
    id: "nova-3-mini",
    name: "Nova 3 Mini",
    group: "Everyday",
    tags: ["Fast"],
    contextSize: 64_000,
  },
  { id: "juniper", name: "Juniper", group: "Everyday", tags: ["Fast"], contextSize: 32_000 },
  { id: "atlas", name: "Atlas", group: "Long documents", contextSize: 1_000_000 },
  { id: "atlas-mini", name: "Atlas Mini", group: "Long documents", contextSize: 500_000 },
  { id: "harbour-large", name: "Harbour Large", group: "Hard problems", contextSize: 200_000 },
  { id: "harbour-code", name: "Harbour Code", group: "Hard problems", tags: ["Code"] },
  { id: "quarry-7b", name: "Quarry 7B", group: "On your own server", tags: ["Open"] },
  { id: "quarry-32b", name: "Quarry 32B", group: "On your own server", tags: ["Open", "Code"] },
];

export default function ModelPickerGroups() {
  return (
    <ModelPicker models={models} defaultValue="atlas">
      <ModelPickerTrigger variant="outline" size="md" />
      <ModelPickerContent />
    </ModelPicker>
  );
}
