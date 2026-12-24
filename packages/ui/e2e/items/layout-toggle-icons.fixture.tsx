import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  DensityToggleIcon,
  FullscreenToggleIcon,
  SidebarToggleIcon,
  ViewToggleIcon,
  WrapToggleIcon,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

export function Icons() {
  const [on, setOn] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOn(!on)}>
        Switch
      </button>
      <div id="icons">
        <SidebarToggleIcon size={96} on={on} data-testid="start" />
        <SidebarToggleIcon size={96} on={on} side="end" data-testid="end" />
        <SidebarToggleIcon size={96} on={on} side="bottom" data-testid="bottom" />
        <FullscreenToggleIcon size={96} on={on} data-testid="corners" />
        <FullscreenToggleIcon size={96} on={on} kind="arrows" data-testid="arrows" />
        <ViewToggleIcon size={96} on={on} data-testid="view" />
        <DensityToggleIcon size={96} on={on} data-testid="density" />
        <WrapToggleIcon size={96} on={on} data-testid="wrap" />
      </div>
      <Collapsible>
        <CollapsibleTrigger>
          <SidebarToggleIcon data-testid="follows" />
          Sidebar
        </CollapsibleTrigger>
        <CollapsibleContent>Pages</CollapsibleContent>
      </Collapsible>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Icons />);
