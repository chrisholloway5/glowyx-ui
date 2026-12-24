// A loader made with useLoader, with and without a delay: use-loader.spec.ts looks at its room.
import { type LoaderOwnProps, useLoader } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Blinker(props: LoaderOwnProps & { id: string }) {
  return useLoader(
    "blinker",
    "aspect-square",
    props,
    null,
    <span style={{ width: "100%", height: "100%", background: "currentColor" }} />,
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <div>
      <Blinker id="at-once" size="lg" />
      <Blinker id="late" size="lg" delay={60_000} />
    </div>,
  );
}
