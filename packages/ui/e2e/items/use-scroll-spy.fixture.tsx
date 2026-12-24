import { useScrollSpy } from "glowyx-ui";
import { useRef } from "react";

/** Long sections, then some that are too short to reach the top. */
const heights = { one: 900, two: 900, three: 900, four: 90, five: 90, six: 90 };
const ids = Object.keys(heights);

const sections = Object.entries(heights).map(([id, height]) => (
  <section key={id} id={id} aria-label={id} style={{ height }}>
    <button type="button">In {id}</button>
  </section>
));

/** Below a fixed header, with links and buttons to each section. */
export function LongPage() {
  const { active, goTo } = useScrollSpy({ ids });
  return (
    <>
      <style>{"html{scroll-padding-top:120px}"}</style>
      <header style={{ position: "fixed", insetInline: 0, top: 0, height: 120, zIndex: 1 }}>
        <output>{String(active)}</output>
        {ids.map((id) => (
          <span key={id}>
            <a href={`#${id}`}>Section {id}</a>{" "}
            <button type="button" onClick={() => goTo(id)}>
              Go {id}
            </button>{" "}
          </span>
        ))}
      </header>
      <main style={{ paddingTop: 300 }}>{sections}</main>
    </>
  );
}

/** A box in the middle of a page that scrolls as well. */
export function Box() {
  const box = useRef<HTMLDivElement>(null);
  const { active, goTo } = useScrollSpy({ ids, target: box, offset: 20 });
  return (
    <div style={{ padding: "50px 0 2000px" }}>
      <output>{String(active)}</output>
      <button type="button" onClick={() => goTo("two")}>
        Go two
      </button>
      <div
        ref={box}
        data-testid="box"
        style={{ height: 400, overflowY: "auto", border: "5px solid" }}
      >
        {sections}
      </div>
    </div>
  );
}
