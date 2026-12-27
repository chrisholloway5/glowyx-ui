import {
  ModelPicker,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "glowyx-ui";

const models = [
  { id: "nova-3", name: "Nova 3", description: "For most questions" },
  { id: "nova-3-mini", name: "Nova 3 Mini", description: "Short answers, right away" },
  { id: "atlas", name: "Atlas", description: "Long documents and tables" },
  { id: "harbour-large", name: "Harbour Large", description: "Hard problems, step by step" },
];

export default function ModelPickerBasic() {
  return (
    <PromptInput className="w-full max-w-xl">
      <PromptInputTextarea placeholder="What would you like to know?" />
      <PromptInputToolbar>
        <ModelPicker models={models} defaultValue="nova-3" />
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}
