import { ChevronToggleIcon, Collapsible, CollapsibleContent, CollapsibleTrigger } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

export function Nested() {
  return (
    <Collapsible>
      <CollapsibleTrigger>
        <ChevronToggleIcon motion="quarter" data-testid="parent" /> Recipes
      </CollapsibleTrigger>
      <CollapsibleContent>
        <Collapsible>
          <CollapsibleTrigger>
            <ChevronToggleIcon motion="quarter" data-testid="child" /> Bread
          </CollapsibleTrigger>
          <CollapsibleContent>Rye bread</CollapsibleContent>
        </Collapsible>
      </CollapsibleContent>
    </Collapsible>
  );
}

export function Switched() {
  const [on, setOn] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOn(!on)}>
        Switch
      </button>
      {(["flip", "turn", "quarter"] as const).map((motion) => (
        <span key={motion}>
          <ChevronToggleIcon motion={motion} on={on} data-testid={motion} />
          <ChevronToggleIcon motion={motion} pair on={on} data-testid={`${motion}-pair`} />
        </span>
      ))}
    </div>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <div>
      <Nested />
      <Switched />
    </div>,
  );
}
