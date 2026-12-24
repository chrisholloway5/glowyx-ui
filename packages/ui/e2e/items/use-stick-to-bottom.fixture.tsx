import { useStickToBottom } from "glowyx-ui";
import { useState } from "react";

export function Log() {
  const [lines, setLines] = useState(40);
  const [height, setHeight] = useState(200);
  const { viewportRef, contentRef, atEnd, following, scrollToEnd } = useStickToBottom();
  return (
    <>
      <button type="button" onClick={() => setLines((count) => count + 5)}>
        Grow
      </button>
      <button type="button" onClick={() => setHeight((now) => (now === 200 ? 120 : 200))}>
        Resize
      </button>
      <button type="button" onClick={() => scrollToEnd()}>
        End
      </button>
      <output>
        {atEnd ? "at the end" : "away"}, {following ? "following" : "free"}
      </output>
      <section
        ref={viewportRef}
        data-glowyx-use-stick-to-bottom=""
        aria-label="Log"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: what scrolls must be reachable
        tabIndex={0}
        style={{ height, width: 300, overflowY: "auto" }}
      >
        <ol ref={contentRef} style={{ margin: 0 }}>
          {Array.from({ length: lines }, (_, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: lines are only ever added at the end
            <li key={index}>Line {index + 1}</li>
          ))}
        </ol>
      </section>
    </>
  );
}
