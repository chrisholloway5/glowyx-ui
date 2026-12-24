import {
  BookmarkToggleIcon,
  HeartToggleIcon,
  PinToggleIcon,
  StarToggleIcon,
  ThumbToggleIcon,
  Toggle,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const icons = {
  heart: HeartToggleIcon,
  star: StarToggleIcon,
  bookmark: BookmarkToggleIcon,
  thumb: ThumbToggleIcon,
  pin: PinToggleIcon,
};

export function InToggles() {
  return (
    <div>
      {Object.entries(icons).map(([name, Icon]) => (
        <Toggle key={name} aria-label={name}>
          <Icon size={48} data-testid={name} />
        </Toggle>
      ))}
    </div>
  );
}

export function Chosen() {
  return (
    <div>
      {Object.entries(icons).map(([name, Icon]) => (
        <Icon key={name} size={48} on data-testid={`${name}-chosen`} />
      ))}
      <ThumbToggleIcon size={48} direction="down" data-testid="down" />
      <ThumbToggleIcon size={48} data-testid="up" />
    </div>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <div>
      <InToggles />
      <Chosen />
    </div>,
  );
}
