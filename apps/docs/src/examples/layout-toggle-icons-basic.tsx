import {
  DensityToggleIcon,
  FullscreenToggleIcon,
  SidebarToggleIcon,
  ViewToggleIcon,
  WrapToggleIcon,
} from "glowyx-ui";

const icons = [
  { icon: SidebarToggleIcon, off: "Sidebar closed", on: "Sidebar open" },
  { icon: FullscreenToggleIcon, off: "In the page", on: "Full screen" },
  { icon: ViewToggleIcon, off: "List", on: "Grid" },
  { icon: DensityToggleIcon, off: "Roomy rows", on: "Dense rows" },
  { icon: WrapToggleIcon, off: "Long lines", on: "Wrapped lines" },
];

export default function LayoutToggleIconsBasic() {
  return (
    <ul className="grid w-full max-w-md gap-y-4 text-sm">
      {icons.map(({ icon: Icon, off, on }) => (
        <li key={on} className="grid grid-cols-2 gap-4">
          <span className="flex min-w-0 items-center gap-3">
            <Icon size={28} on={false} />
            <span className="min-w-0 wrap-break-word">{off}</span>
          </span>
          <span className="flex min-w-0 items-center gap-3">
            <Icon size={28} on />
            <span className="min-w-0 wrap-break-word">{on}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
