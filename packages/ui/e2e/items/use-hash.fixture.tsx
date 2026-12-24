import { useHash } from "glowyx-ui";
import { useLayoutEffect } from "react";

declare global {
  interface Window {
    /** What the page showed when React had just taken it over. */
    painted: string | null | undefined;
  }
}

/** Buttons far above the section that they name. */
export function Sections() {
  const [hash, setHash] = useHash({ server: "none yet" });
  useLayoutEffect(() => {
    // Nothing is painted before the microtasks are done, and React's later effects come after them.
    queueMicrotask(() => {
      window.painted ??= document.querySelector("output")?.textContent;
    });
  }, []);
  return (
    <>
      <output>{hash}</output>
      <button type="button" onClick={() => setHash("terms")}>
        Name it
      </button>
      <button type="button" onClick={() => setHash("terms", { scroll: true })}>
        Go there
      </button>
      <button type="button" onClick={() => setHash("terms", { history: "push", scroll: true })}>
        Go there and back
      </button>
      <a href="#terms">Terms</a>
      <div style={{ height: 3000 }} />
      <h2 id="terms">The terms</h2>
      <div style={{ height: 3000 }} />
    </>
  );
}
