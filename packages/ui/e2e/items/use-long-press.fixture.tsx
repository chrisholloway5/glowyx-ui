import { useLongPress } from "glowyx-ui";
import { useState } from "react";

export function Page() {
  const [calls, setCalls] = useState<string[]>([]);
  const say = (call: string) => setCalls((before) => [...before, call]);
  const pressProps = useLongPress(() => say("long"), {
    onStart: () => say("start"),
    onCancel: () => say("cancel"),
  });
  return (
    <div>
      <div
        data-testid="list"
        style={{ height: 300, width: 300, overflow: "auto", border: "1px solid" }}
      >
        {/* biome-ignore lint/a11y/useValidAnchor: it is a link, and only notes that it was followed. */}
        <a
          href="#opened"
          {...pressProps}
          onClick={() => say("click")}
          onContextMenu={(event) => say(event.defaultPrevented ? "no menu" : "menu")}
          style={{ ...pressProps.style, display: "block", height: 200 }}
        >
          A photo of the lake
        </a>
        <p style={{ height: 1000 }}>More</p>
      </div>
      <output data-testid="calls">{calls.join(" ")}</output>
    </div>
  );
}
