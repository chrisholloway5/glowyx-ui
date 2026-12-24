// A Pager with everything in it, in a box whose width a test sets.
import { Pager, PagerRange, PagerSize } from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <div id="box" style={{ width: 900 }}>
    <Pager total={2360}>
      <PagerRange />
      <PagerSize />
    </Pager>
  </div>,
);
