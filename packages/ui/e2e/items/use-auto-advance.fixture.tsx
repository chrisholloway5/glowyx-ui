// Panels that change every 400 ms, below a page's worth of room: use-auto-advance.spec.ts takes over.
import { useAutoAdvance } from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server.browser";

function Tour() {
  const region = useRef<HTMLElement>(null);
  const [value, setValue] = useState(0);
  const { playing, canPlay, toggle, progress } = useAutoAdvance({
    ref: region,
    // So many that no round ends while a test looks.
    count: 1000,
    value,
    onValueChange: setValue,
    interval: 400,
  });
  return (
    <section ref={region} aria-label="Tour" style={{ height: 200, border: "1px solid" }}>
      {canPlay && (
        <button type="button" onClick={toggle}>
          <b>{playing ? "Stop changing" : "Start changing"}</b>
        </button>
      )}
      <output style={{ display: "block", marginTop: 40 }}>{value}</output>
      <i
        key={progress.key}
        data-testid="time"
        style={{ ...progress.style, animationName: "goes", animationTimingFunction: "linear" }}
      />
      <style>{"@keyframes goes { from { opacity: 0 } }"}</style>
    </section>
  );
}

const page = (
  <>
    <button type="button">Elsewhere</button>
    <div style={{ height: 100 }} />
    <Tour />
    <div style={{ height: 3000 }} />
  </>
);
const box = document.getElementById("root") as HTMLElement;
const root = createRoot(box);
root.render(page);

// The same page as from a server: its HTML is there first, and the script comes when the test says so.
window.addEventListener("server", () => {
  root.unmount();
  const drawn = document.createElement("div");
  drawn.innerHTML = renderToString(page);
  box.replaceChildren(drawn);
  window.addEventListener("script", () => hydrateRoot(drawn, page));
});
