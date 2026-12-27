import { createElement, type ElementType } from "react";
import { createRoot } from "react-dom/client";
import * as icons from "../../src/components/icons/animated-communication.js";

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <div>
      {Object.entries<ElementType>(icons).map(([name, Icon]) =>
        createElement(Icon, { key: name, "data-testid": name, size: 48, weight: "bold" }),
      )}
    </div>,
  );
}
