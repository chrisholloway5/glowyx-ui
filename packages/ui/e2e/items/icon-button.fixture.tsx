import {
  IconButton,
  IconToggle,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  TooltipProvider,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const icon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
  </svg>
);

const sizes = ["xs", "sm", "md", "lg"] as const;

export function Badges() {
  return (
    <div>
      {sizes.map((size) => (
        <span key={size} data-testid={size} style={{ display: "inline-block", overflow: "auto" }}>
          <IconButton label="None" size={size} tooltip={false}>
            {icon}
          </IconButton>
          <IconButton label="Most" size={size} badge={1000} tooltip={false}>
            {icon}
          </IconButton>
          <IconButton label="Dot" size={size} badge tooltip={false}>
            {icon}
          </IconButton>
          <IconToggle label="Toggle" size={size} badge={1000} tooltip={false}>
            {icon}
          </IconToggle>
        </span>
      ))}
    </div>
  );
}

/** A dot on what forced colours paint in their own way: a filled button and a pressed toggle. */
export function Dots() {
  return (
    <div data-testid="dots">
      <IconButton label="Filled" variant="default" badge tooltip={false} />
      <IconButton label="Red" variant="destructive" badge tooltip={false} />
      <IconButton label="Plain" badge tooltip={false} />
      <IconToggle label="Pressed" defaultPressed badge tooltip={false} />
    </div>
  );
}

export function Saves() {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(0);
  return (
    <div>
      <IconButton
        label="Save"
        loading={saving}
        onClick={() => {
          setSaving(true);
          setSaved(saved + 1);
        }}
      >
        {icon}
      </IconButton>
      <output>{saved}</output>
    </div>
  );
}

export function WithAMenu() {
  return (
    <Menu>
      <MenuTrigger render={<IconButton label="More" />}>{icon}</MenuTrigger>
      <MenuContent>
        <MenuItem>Rename</MenuItem>
      </MenuContent>
    </Menu>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <TooltipProvider delay={0}>
      <div style={{ padding: 80 }}>
        <Badges />
        <Saves />
        <WithAMenu />
        <IconButton label="Home" shortcut="g" render={<a href="#home">Home</a>}>
          {icon}
        </IconButton>
        <Dots />
      </div>
    </TooltipProvider>,
  );
}
