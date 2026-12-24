import { TableOfContents, TableOfContentsList, TableOfContentsProgress } from "glowyx-ui";
import { useState } from "react";

/** Long sections, then some that are too short to reach the top. */
const sections = Array.from({ length: 24 }, (_, i) => ({
  id: `part-${i + 1}`,
  label: `Part ${i + 1}`,
  height: i < 20 ? 500 : 60,
}));

const text = sections.map(({ id, label, height }) => (
  <section key={id} style={{ height }}>
    <h2 id={id} style={{ margin: 0 }}>
      {label}
    </h2>
  </section>
));

/** More headings than fit beside the text. */
export function Long() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "200px 1fr" }}>
      <TableOfContents items={sections} wideFrom="always">
        <TableOfContentsProgress data-testid="progress" />
        <TableOfContentsList data-testid="list" />
      </TableOfContents>
      <article>{text}</article>
    </div>
  );
}

/** A bar over the text. */
export function Bar() {
  return (
    <div>
      <TableOfContents items={sections} />
      <article>{text}</article>
    </div>
  );
}

/** Headings of the page, of which one is in a closed section and one comes later. */
export function Collected() {
  const [more, setMore] = useState(false);
  return (
    <>
      <TableOfContents wideFrom="always" />
      <main>
        <h2>Setup</h2>
        <h2>Setup</h2>
        <details>
          <summary>More</summary>
          <h2>Hidden</h2>
        </details>
        <div style={{ display: "none" }}>
          <h2>Not drawn</h2>
        </div>
        {more && <h2>Later</h2>}
        <button type="button" onClick={() => setMore(true)}>
          Add
        </button>
      </main>
    </>
  );
}
