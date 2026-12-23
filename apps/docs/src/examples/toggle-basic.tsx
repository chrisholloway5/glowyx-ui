import { Toggle } from "glowyx-ui";
import { Bold } from "lucide-react";

export default function ToggleBasic() {
  return (
    <Toggle aria-label="Bold">
      <Bold aria-hidden="true" />
    </Toggle>
  );
}
