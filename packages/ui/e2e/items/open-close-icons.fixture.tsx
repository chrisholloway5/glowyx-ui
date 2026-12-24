import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  FolderToggleIcon,
  LockToggleIcon,
  MailToggleIcon,
  PhoneToggleIcon,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

export function Things() {
  const [on, setOn] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOn(!on)}>
        Switch
      </button>
      <LockToggleIcon size={96} on={on} data-testid="lock" />
      <PhoneToggleIcon size={96} on={on} data-testid="phone" />
      <MailToggleIcon size={96} on={on} data-testid="mail" />
      <Collapsible>
        <CollapsibleTrigger style={{ display: "flex" }}>
          <FolderToggleIcon filled data-testid="folder" />
          <span>Photographs</span>
        </CollapsibleTrigger>
        <CollapsibleContent>12 pictures</CollapsibleContent>
      </Collapsible>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Things />);
