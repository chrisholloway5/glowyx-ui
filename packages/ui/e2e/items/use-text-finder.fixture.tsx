// Highlights, ranges over several elements and boxes that scroll, which jsdom has none of.
import { StrictMode, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { useTextFinder } from "../../src/hooks/use-text-finder.js";

const lines = Array.from({ length: 40 }, (_, i) => i);

function Page() {
  const text = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("plum");
  const [isOpen, setIsOpen] = useState(false);
  const { count, index, next, previous } = useTextFinder(text, query);

  return (
    <>
      {/* It stays in view: Firefox scrolls back to a field that somebody types into. */}
      <div style={{ position: "sticky", top: 0 }}>
        <input aria-label="Find" value={query} onChange={(event) => setQuery(event.target.value)} />
        <output>{`${index + 1} of ${count}`}</output>
        <button type="button" onClick={next}>
          Next
        </button>
        <button type="button" onClick={previous}>
          Previous
        </button>
        <button type="button" onClick={() => setIsOpen(!isOpen)}>
          Fold
        </button>
      </div>
      <div style={{ height: 900 }} />
      <div
        ref={text}
        className="text"
        data-testid="box"
        style={{ height: 200, overflowY: "auto", scrollPaddingTop: 40, lineHeight: "20px" }}
      >
        <p>
          A pl<em>um</em> and a pear.
        </p>
        {/* One element that is longer than the box. */}
        <p>
          {lines.map((line) => (
            <span key={line}>
              Line {line}
              {line === 30 && " with a plum"}
              <br />
            </span>
          ))}
        </p>
        <pre data-testid="wide" style={{ width: 200, overflowX: "auto" }}>
          {`${"far ".repeat(40)}plum${" away".repeat(20)}`}
        </pre>
        <p style={{ visibility: "hidden" }}>plum</p>
        <p style={{ contentVisibility: "hidden" }}>plum</p>
        <details open={isOpen}>
          <summary>More</summary>
          <p>The last plum.</p>
        </details>
      </div>
      <div style={{ height: 900 }} />
    </>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <Page />
  </StrictMode>,
);
