// The browser's own pictures of the page, which jsdom has none of.
import { StrictMode, startTransition, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { useViewTransition } from "../../src/hooks/use-view-transition.js";

const later = () => new Promise((resolve) => setTimeout(resolve, 60));

const parts = Array.from({ length: 15 }, (_, part) => part);

/** One of many parts of a page, which React draws a few at a time when nothing presses. */
function Slow() {
  const until = performance.now() + 4;
  while (performance.now() < until);
  return null;
}

function Page() {
  const { transition, running } = useViewTransition();
  const [isLarge, setIsLarge] = useState(false);
  const [ends, setEnds] = useState<string[]>([]);
  const [presses, setPresses] = useState(0);
  const [, setDraws] = useState(0);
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
      {/* As a router does: with low priority, and without a promise. */}
      <button type="button" onClick={() => go(() => startTransition(() => setIsLarge(true)))}>
        Route
      </button>
      <button
        type="button"
        onClick={() =>
          go(async () => {
            await later();
            startTransition(() => setIsLarge(true));
          })
        }
      >
        Fetch
      </button>
      <button type="button" onClick={() => startTransition(() => setDraws((now) => now + 1))}>
        Draw
      </button>
      <button type="button" onClick={() => go(() => go(() => setIsLarge(true)))}>
        Nest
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
      {isLarge && parts.map((part) => <Slow key={part} />)}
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
