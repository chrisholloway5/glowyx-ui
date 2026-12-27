import { createElement, type ElementType } from "react";
import { createRoot } from "react-dom/client";
import * as icons from "../../src/components/icons/animated-people.js";

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    // White on a ground without green, for the pictures of ../state-icons.ts.
    <div style={{ background: "rgb(200 0 0)", color: "white", width: 480, lineHeight: 0 }}>
      {Object.entries<ElementType>(icons).map(([name, Icon]) =>
        createElement(Icon, { key: name, "data-testid": name, size: 96, weight: "bold" }),
      )}
    </div>,
  );
}
