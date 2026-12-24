import {
  Button,
  Drawer,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
  MenuCloseIcon,
  Toggle,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

export function InADrawer() {
  return (
    <Drawer side="bottom">
      <DrawerTrigger render={<Button size="icon" aria-label="Pages" />}>
        <MenuCloseIcon data-testid="in-a-drawer" />
      </DrawerTrigger>
      <DrawerContent>
        <DrawerTitle>Pages</DrawerTitle>
      </DrawerContent>
    </Drawer>
  );
}

export function InATree() {
  return (
    <div role="tree" aria-label="Files">
      <div role="treeitem" aria-expanded="true" aria-selected="false" tabIndex={-1}>
        <button type="button">
          <MenuCloseIcon data-testid="in-a-tree" />
        </button>
      </div>
    </div>
  );
}

export function Switched() {
  const [on, setOn] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOn(!on)}>
        Switch
      </button>
      {(["cross", "arrow", "chevron"] as const).map((to) => (
        <span key={to}>
          <MenuCloseIcon to={to} on={on} data-testid={to} />
          <MenuCloseIcon to={to} on={on} lines={2} align="start" data-testid={`${to}-2`} />
        </span>
      ))}
    </div>
  );
}

export function Sizes() {
  return (
    <div>
      <MenuCloseIcon on data-testid="alone" />
      <Button size="icon" aria-label="Its own size">
        <MenuCloseIcon data-testid="in-a-button" />
      </Button>
      <Button size="icon" aria-label="A size">
        <MenuCloseIcon size="lg" data-testid="sized" />
      </Button>
      <Toggle size="icon" aria-label="A number">
        <MenuCloseIcon size={30} data-testid="number" />
      </Toggle>
      <Button size="icon" aria-label="A class">
        <MenuCloseIcon className="size-5" data-testid="class" />
      </Button>
    </div>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <div>
      <InADrawer />
      <InATree />
      <Switched />
      <Sizes />
    </div>,
  );
}
