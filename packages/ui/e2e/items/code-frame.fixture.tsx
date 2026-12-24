import { CodeFrame } from "glowyx-ui";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server.browser";

const text = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    index % 5 === 0
      ? `line ${index + 1} = ${"some words that make it long ".repeat(6)}`
      : `line ${index + 1}`,
  ).join("\n");

const frame = (
  <CodeFrame label="date.ts" lines={80} maxLines={12} wrapToggle data-testid="folds">
    <pre>
      <code>{text(80)}</code>
    </pre>
  </CodeFrame>
);

const root = document.getElementById("root");
if (root) {
  root.innerHTML = `<div style="height:200px"></div><div id="frame">${renderToString(frame)}</div><div id="rest"></div>`;
  const place = document.getElementById("frame") as HTMLElement;
  const before = place.getBoundingClientRect().height;
  hydrateRoot(place, frame);
  createRoot(document.getElementById("rest") as HTMLElement).render(
    <>
      <output>{before}</output>
      <CodeFrame label="long.ts" lines={80} wrapToggle data-testid="open">
        <pre>
          <code>{text(80)}</code>
        </pre>
      </CodeFrame>
      <div style={{ height: 1500 }} />
    </>,
  );
}
