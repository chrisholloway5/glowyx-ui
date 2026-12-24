import { useRovingFocus } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const tiles = Array.from({ length: 11 }, (_, index) => `tile ${index + 1}`);

/** Tiles in two parts with a heading between them: the last row of the first part is short. */
function Tiles() {
  const { rootProps, itemProps } = useRovingFocus({ columns: "auto" });
  const row = { display: "flex", flexWrap: "wrap", gap: 10 } as const;
  const draw = (name: string) => (
    <button
      key={name}
      type="button"
      style={{ boxSizing: "border-box", width: 60, height: 40 }}
      {...itemProps(name)}
    >
      {name}
    </button>
  );
  return (
    <div role="toolbar" aria-label="Tiles" data-testid="tiles" {...rootProps}>
      <div style={row}>{tiles.slice(0, 5).map(draw)}</div>
      <h2>More</h2>
      <div style={row}>{tiles.slice(5).map(draw)}</div>
    </div>
  );
}

function Words() {
  const [words, setWords] = useState(["New York", "New Zealand", "Norway", "Oman"]);
  const [out, setOut] = useState<string>();
  const [pressed, setPressed] = useState("none");
  const { rootProps, itemProps, active } = useRovingFocus({ typeahead: true });
  return (
    <div role="toolbar" aria-label="Words" {...rootProps}>
      {words.map((word) => (
        <button
          key={word}
          type="button"
          onClick={() => setPressed(word)}
          onKeyDown={(event) => {
            if (event.key === "Delete") setWords(words.filter((other) => other !== word));
            if (event.key === "F2") setOut(word);
          }}
          {...itemProps(word, { disabled: word === out })}
        >
          {word}
        </button>
      ))}
      <input aria-label="Other" defaultValue="ab" {...itemProps("other")} />
      <p data-testid="pressed">{pressed}</p>
      <p data-testid="active">{active}</p>
    </div>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <>
      <Tiles />
      <Words />
      <button type="button">after</button>
    </>,
  );
}
