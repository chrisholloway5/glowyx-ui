import {
  SetupChecklist,
  SetupChecklistAction,
  SetupChecklistContent,
  SetupChecklistHeader,
  SetupChecklistItem,
  useEdgeInset,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Bar() {
  const inset = useEdgeInset("bottom");
  return (
    <div ref={inset} style={{ position: "fixed", insetInline: 0, bottom: 0, height: 60 }}>
      We use cookies
    </div>
  );
}

function Steps() {
  const [done, setDone] = useState<string[]>([]);
  return (
    <SetupChecklist value={done} closable restoreHint="You find it under Help." rememberAs="steps">
      <SetupChecklistHeader>First steps</SetupChecklistHeader>
      <SetupChecklistItem
        id="guide"
        title="Read the guide"
        onDoneChange={(isDone) => setDone(isDone ? ["guide"] : [])}
      >
        <SetupChecklistContent>
          <p>It has three pages.</p>
        </SetupChecklistContent>
      </SetupChecklistItem>
      <SetupChecklistItem id="team" title="Invite your team">
        <SetupChecklistContent>
          <p>Up to five people.</p>
          <SetupChecklistAction onClick={() => setDone(["guide", "team"])}>
            Invite people
          </SetupChecklistAction>
        </SetupChecklistContent>
      </SetupChecklistItem>
    </SetupChecklist>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <Steps />
    <SetupChecklist variant="floating" closable restoreHint="The tour is under Help.">
      <SetupChecklistHeader>Tour</SetupChecklistHeader>
      <SetupChecklistItem id="a" title="Look around" />
    </SetupChecklist>
    <Bar />
  </>,
);
