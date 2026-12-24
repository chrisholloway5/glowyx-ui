import {
  DensityToggleIcon,
  FullscreenToggleIcon,
  SidebarToggleIcon,
  ViewToggleIcon,
  WrapToggleIcon,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type layoutToggleIcons from "../content/items/layout-toggle-icons.ts";

export default function LayoutToggleIconsVariant({
  icon,
  state,
  ...props
}: CombinationOf<typeof layoutToggleIcons>) {
  const own = { ...props, on: state === "on" };
  switch (icon) {
    case "sidebar-start":
      return <SidebarToggleIcon {...own} />;
    case "sidebar-end":
      return <SidebarToggleIcon {...own} side="end" />;
    case "sidebar-bottom":
      return <SidebarToggleIcon {...own} side="bottom" />;
    case "fullscreen-corners":
      return <FullscreenToggleIcon {...own} />;
    case "fullscreen-arrows":
      return <FullscreenToggleIcon {...own} kind="arrows" />;
    case "view":
      return <ViewToggleIcon {...own} />;
    case "density":
      return <DensityToggleIcon {...own} />;
    case "wrap":
      return <WrapToggleIcon {...own} />;
  }
}
