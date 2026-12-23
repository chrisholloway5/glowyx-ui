import { Toggle } from "glowyx-ui";
import { Bold } from "lucide-react";

export default function ToggleBasic() {
  return (
    <Toggle size="icon" defaultPressed aria-label="Bold">
      <Bold aria-hidden="true" />
    </Toggle>
  );
}
