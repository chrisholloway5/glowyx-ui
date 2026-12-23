import { Toggle, ToggleGroup } from "glowyx-ui";
import { Bold, Italic, Underline } from "lucide-react";

export default function ToggleGroupMultiple() {
  return (
    <ToggleGroup
      aria-label="Text formatting"
      variant="outline"
      size="icon"
      multiple
      defaultValue={["bold", "italic"]}
    >
      <Toggle value="bold" aria-label="Bold">
        <Bold aria-hidden="true" />
      </Toggle>
      <Toggle value="italic" aria-label="Italic">
        <Italic aria-hidden="true" />
      </Toggle>
      <Toggle value="underline" aria-label="Underline">
        <Underline aria-hidden="true" />
      </Toggle>
    </ToggleGroup>
  );
}
