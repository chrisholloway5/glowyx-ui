import { useComposing } from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const ref = useRef<HTMLDivElement>(null);
  const { composing, isComposing } = useComposing(ref);
  const [sent, setSent] = useState(0);
  return (
    <div ref={ref}>
      <input
        aria-label="Message"
        onKeyDown={(event) => {
          if (event.key === "Enter" && !isComposing(event)) setSent((before) => before + 1);
        }}
      />
      <output data-testid="composing">{String(composing)}</output>
      <output data-testid="sent">{sent}</output>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
