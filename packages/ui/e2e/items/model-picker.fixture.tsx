import {
  ModelPicker,
  ModelPickerContent,
  ModelPickerEffort,
  ModelPickerList,
  ModelPickerSearch,
  ModelPickerTrigger,
} from "glowyx-ui";

const models = [
  { id: "nova-3", name: "Nova 3", description: "For most questions" },
  { id: "atlas", name: "Atlas", disabled: true, disabledReason: "Needs the Team plan" },
  { id: "harbour", name: "Harbour", description: "Hard problems" },
];

const levels = [
  { value: "low", label: "Low", description: "A few seconds." },
  { value: "high", label: "High", description: "Up to a minute." },
];

export const Effort = () => (
  <div style={{ padding: 20 }}>
    <ModelPicker models={models} defaultValue="harbour">
      <ModelPickerTrigger />
      <ModelPickerContent>
        <ModelPickerSearch />
        <ModelPickerList />
        <ModelPickerEffort levels={levels} defaultValue="low" />
      </ModelPickerContent>
    </ModelPicker>
    <button type="button">After</button>
  </div>
);
