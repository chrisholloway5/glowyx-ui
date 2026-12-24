// One trail that folds by its width, and one with a menu of places beside the present one.
import { BreadcrumbsTrail } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const path = ["Home", "Offices", "Netherlands", "Amsterdam", "Second floor", "Meeting rooms"];
const items = path.map((label, index) =>
  index === path.length - 1 ? { label } : { label, href: `#${index}` },
);

createRoot(document.getElementById("root") as HTMLElement).render(
  <div id="box" style={{ width: "100%" }}>
    <BreadcrumbsTrail items={items} />
  </div>,
);
