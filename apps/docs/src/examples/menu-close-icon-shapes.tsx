import { MenuCloseIcon, Toggle } from "glowyx-ui";

export default function MenuCloseIconShapes() {
  return (
    <div className="flex flex-wrap gap-3">
      <Toggle variant="outline" defaultPressed>
        <MenuCloseIcon to="cross" /> Menu
      </Toggle>
      <Toggle variant="outline" defaultPressed>
        <MenuCloseIcon to="arrow" /> Sidebar
      </Toggle>
      <Toggle variant="outline" defaultPressed>
        <MenuCloseIcon to="chevron" /> Details
      </Toggle>
    </div>
  );
}
