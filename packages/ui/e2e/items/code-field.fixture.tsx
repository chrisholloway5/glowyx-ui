import { CodeField, jsonRules } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const long = `{\n  "about": "${"a few words that go on ".repeat(8)}",\n  "b": 1\n}`;
const colored = (text: string) =>
  text.split(/(\s+)/).map((part, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: a part is its place
    <span key={i} style={{ color: i % 4 ? "teal" : "purple" }}>
      {part}
    </span>
  ));

createRoot(document.getElementById("root") as HTMLElement).render(
  <div style={{ width: 360, padding: 20, display: "grid", gap: 20 }}>
    <CodeField aria-label="Wrapped" wrap defaultValue={long} highlight={colored} />
    <CodeField aria-label="Wide" defaultValue={long} highlight={colored} {...jsonRules} />
    <CodeField aria-label="Short" maxRows={5} />
    <button type="button">After</button>
  </div>,
);
