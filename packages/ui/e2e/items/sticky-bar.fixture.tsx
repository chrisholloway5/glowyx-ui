import { StickyBar } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const box = { display: "inline-block", width: 200, height: 40 };

function Scene() {
  const [scene, setScene] = useState("two");
  const [flips, setFlips] = useState<boolean[]>([]);
  const first =
    scene === "two" ? (
      <StickyBar data-testid="first" onStuckChange={(stuck) => setFlips([...flips, stuck])}>
        <div style={{ lineHeight: 0 }}>
          <span style={box} />
          <span style={box} />
        </div>
      </StickyBar>
    ) : (
      <StickyBar
        data-testid="first"
        hideOnScroll={scene === "hide" || scene === "both"}
        stuckOnly={scene === "only"}
      >
        <div style={{ height: scene === "tall" ? 400 : 60 }}>
          <button type="button">In the bar</button>
        </div>
      </StickyBar>
    );
  return (
    <>
      <div style={{ height: 100 }}>
        {["two", "hide", "both", "tall", "only"].map((name) => (
          <button key={name} type="button" onClick={() => setScene(name)}>
            {name}
          </button>
        ))}
        <output>{flips.join(" ")}</output>
      </div>
      {first}
      <div style={{ height: 200 }} />
      {(scene === "two" || scene === "both") && (
        <StickyBar data-testid="second">
          <div style={{ height: 30 }} />
        </StickyBar>
      )}
      <div style={{ height: 1000 }} />
      <a href="#far">Far down</a>
      <div style={{ height: 3000 }} />
      <StickyBar edge="bottom" data-testid="last">
        <div style={{ height: 50 }} />
      </StickyBar>
      <div style={{ height: 300 }} />
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Scene />);
