// The browser's own pictures of the page, which jsdom has none of.
import { StrictMode, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { useViewTransition } from "../../src/hooks/use-view-transition.js";

const later = () => new Promise((resolve) => setTimeout(resolve, 60));

function Page() {
  const { transition, running } = useViewTransition();
  const [isLarge, setIsLarge] = useState(false);
  const [ends, setEnds] = useState<string[]>([]);
  const [presses, setPresses] = useState(0);
  const picture = useRef<HTMLDivElement>(null);
  const size = isLarge ? 200 : 40;

  const go = (update: () => unknown) =>
    transition(update, { names: { photo: () => picture.current }, types: ["grow"] })
      .catch((error: Error) => error.message)
      .then((end) => setEnds((before) => [...before, end]));

  return (
    <div style={{ padding: 20 }}>
      <button type="button" onClick={() => go(() => setIsLarge((now) => !now))}>
        Swap
      </button>
      <button
        type="button"
        onClick={() =>
          go(async () => {
            await later();
            setIsLarge(true);
          })
        }
      >
        Load
      </button>
      <button
        type="button"
        onClick={() =>
          go(() => {
            throw new Error("no such page");
          })
        }
      >
        Break
      </button>
      <button type="button" onClick={() => setPresses(presses + 1)}>
        Count
      </button>
      {/* Another element each time, as on another page. */}
      <div
        key={size}
        ref={picture}
        data-testid="picture"
        style={{ width: size, height: size, background: "teal" }}
      />
      <output>{`${ends.join(" ")} ${running} ${presses}`.trim()}</output>
    </div>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <Page />
    </StrictMode>,
  );
}
