import { useWindowSize } from "glowyx-ui";
import { useRef } from "react";
import { createRoot } from "react-dom/client";

function Size({ name }: { name: string }) {
  const size = useWindowSize();
  const renders = useRef(0);
  renders.current += 1;
  return (
    <p data-testid={name} data-renders={renders.current}>
      {size ? `${size.width} ${size.height}` : "unknown"}
    </p>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <div style={{ height: 3000 }}>
      <Size name="one" />
      <Size name="two" />
    </div>,
  );
}
