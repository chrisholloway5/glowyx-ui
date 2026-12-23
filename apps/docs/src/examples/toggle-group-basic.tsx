import { Toggle, ToggleGroup } from "glowyx-ui";
import { AlignCenter, AlignLeft, AlignRight } from "lucide-react";

export default function ToggleGroupBasic() {
  return (
    <ToggleGroup aria-label="Text alignment" size="icon" defaultValue={["left"]}>
      <Toggle value="left" aria-label="Align left">
        <AlignLeft aria-hidden="true" />
      </Toggle>
      <Toggle value="center" aria-label="Align center">
        <AlignCenter aria-hidden="true" />
      </Toggle>
      <Toggle value="right" aria-label="Align right">
        <AlignRight aria-hidden="true" />
      </Toggle>
    </ToggleGroup>
  );
}
