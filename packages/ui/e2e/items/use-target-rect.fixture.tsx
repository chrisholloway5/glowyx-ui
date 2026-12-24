import { useState } from "react";
import { createRoot } from "react-dom/client";
import { type RectTarget, useTargetRect } from "../../src/hooks/use-target-rect.js";

const inShadow = () =>
  document.querySelector("#host")?.shadowRoot?.querySelector("[data-target]") ?? null;

const targets: Record<string, RectTarget> = {
  none: null,
  nested: "#nested",
  scaled: "#scaled",
  fixed: "#fixed",
  details: "#details",
  shadow: inShadow,
};

/** A line round the target of the button pressed last. */
function App() {
  const [name, setName] = useState("nested");
  const { status, rect } = useTargetRect(targets[name] ?? null);
  return (
    <>
      <div style={{ position: "fixed", top: 0, right: 0 }}>
        {Object.keys(targets).map((name) => (
          <button key={name} type="button" onClick={() => setName(name)}>
            {name}
          </button>
        ))}
        <output>{status}</output>
      </div>
      {rect && (
        <div
          data-testid="frame"
          style={{
            position: "fixed",
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
            outline: "2px solid red",
            pointerEvents: "none",
          }}
        />
      )}
    </>
  );
}

const page = document.createElement("div");
page.innerHTML = `
  <div id="above" style="height: 20px"></div>
  <div id="outer" style="width: 300px; height: 200px; overflow: auto; border: 5px solid">
    <div style="height: 80px"></div>
    <div id="inner" style="height: 150px; overflow: auto">
      <div style="height: 40px"></div>
      <div id="nested" style="width: 120px; height: 60px; background: silver">Nested</div>
      <div style="height: 600px"></div>
    </div>
    <div style="height: 600px"></div>
  </div>
  <div style="width: 200px; height: 100px; overflow: hidden; border: 10px solid; transform: scale(0.5); transform-origin: 0 0">
    <div id="scaled" style="width: 400px; height: 400px"></div>
  </div>
  <div style="width: 50px; height: 50px; overflow: hidden">
    <div id="fixed" style="position: fixed; left: 400px; top: 300px; width: 100px; height: 30px"></div>
  </div>
  <details><summary>More</summary><div id="details" style="width: 100px; height: 30px"></div></details>
  <div id="host"></div>
  <div style="height: 2000px"></div>`;
document.body.append(page);
const shadow = document.querySelector("#host")?.attachShadow({ mode: "open" });
if (shadow) {
  shadow.innerHTML = `<div id="box" style="width: 200px; height: 100px; overflow: auto">
    <div style="height: 50px"></div><div data-target style="width: 90px; height: 30px"></div>
    <div style="height: 500px"></div></div>`;
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
