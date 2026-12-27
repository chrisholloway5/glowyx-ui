import { Citation, CitationGroup, type CitationSource } from "glowyx-ui";
import { useState } from "react";

const guide: CitationSource = {
  title: "Lemon trees in winter",
  href: "https://garden.example/lemon",
  quote: "Keep the tree in a bright room between 5 and 12 °C.",
};
const long: CitationSource = {
  title: "The orangery of a small house, and how it was built from old windows",
  host: "Handbook, page 12",
  quote:
    "It stands at the south wall. On cold nights a lamp with a small flame was put in it, and on warm days its door stood open, so that it never got warmer than the trees like it.",
};

export const Text = () => (
  <main style={{ padding: "300px 40px", width: 420, font: "16px/28px sans-serif" }}>
    <p data-glowyx-citation="" id="with">
      It wants a cool room.
      <Citation index={1} source={guide} /> Water it rarely,
      <CitationGroup>
        <Citation index={2} source={guide} />
        <Citation index={3} source={long} />
        <Citation index={4} source={guide} />
      </CitationGroup>{" "}
      and wait until March.
      <Citation support="none" />
    </p>
    <p id="without">It wants a cool room.</p>
    <button type="button">Elsewhere</button>
  </main>
);

/** The box is made narrower by the spec. The full stop is one after which a line may end. */
export const Breaks = () => (
  <main style={{ font: "16px/28px sans-serif" }}>
    <div data-glowyx-citation="" id="box" style={{ width: 400 }}>
      <p>
        One two three<span className="end">.</span>
        <Citation index={12} source={guide} /> Four five six seven
        <span className="end"> eight</span>
        <Citation index={3} source={guide} /> nine 水は少しだけやります
        <span className="end">。</span>
        <Citation index={4} source={guide} />
      </p>
    </div>
  </main>
);

export const Late = () => {
  const [source, setSource] = useState<CitationSource>();
  return (
    <main style={{ padding: 40, width: 300, font: "16px/28px sans-serif" }}>
      <p data-glowyx-citation="">
        It wants a cool room.
        <Citation index={1} source={source} /> <span id="after">Water it rarely.</span>
      </p>
      <button type="button" onClick={() => setSource(guide)}>
        It arrives
      </button>
    </main>
  );
};
