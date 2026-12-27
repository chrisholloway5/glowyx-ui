"use client";

import { useFrameMessages } from "glowyx-ui";
import { useRef, useState } from "react";

interface Height {
  type: "height";
  height: number;
}

const isHeight = (data: unknown): data is Height =>
  typeof data === "object" && data !== null && "type" in data && data.type === "height";

// The page in the frame. It tells how tall it is, now and whenever that changes.
const page = `<!doctype html>
<style>body { margin: 0; padding: 16px; font: 14px system-ui; background: #fff; color: #111 }</style>
<details>
  <summary>What does the ferry cost?</summary>
  <p>£6.40 for grown-ups, £3.20 for children. Bicycles go free.</p>
  <p>You can pay on board, by card or in cash.</p>
</details>
<script>
  new ResizeObserver(() => {
    parent.postMessage({ type: "height", height: document.body.offsetHeight }, "*");
  }).observe(document.body);
</script>`;

export default function UseFrameMessagesBasic() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(50);

  useFrameMessages<never, Height>({
    frame,
    // A frame with sandbox and without allow-same-origin has this origin.
    origin: "null",
    accepts: isHeight,
    onMessage: (data) => setHeight(data.height),
  });

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <iframe
        ref={frame}
        title="Questions about the ferry"
        srcDoc={page}
        sandbox="allow-scripts"
        className="w-full rounded-lg border border-border"
        style={{ height: height + 2 }}
      />
      <p className="text-muted-foreground text-sm">
        Open the question: the page in the frame tells its height, and the frame grows.
      </p>
    </div>
  );
}
