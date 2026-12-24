import {
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  NavList,
  NavListAction,
  NavListBadge,
  NavListGroup,
  NavListIcon,
  NavListItem,
  NavListLink,
  type NavListProps,
  NavListSub,
  NavListSubTrigger,
} from "glowyx-ui";
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

const icon = (
  <NavListIcon>
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
      <circle cx="12" cy="12" r="10" />
    </svg>
  </NavListIcon>
);

function Example(props: Omit<NavListProps, "label">) {
  return (
    <NavList label="Main" {...props}>
      <NavListItem>
        <NavListLink href="#home" current>
          {icon}
          Home
        </NavListLink>
      </NavListItem>
      <NavListItem value="projects">
        <NavListLink href="#projects">
          {icon}
          Projects of the department of long names
          <NavListBadge value={12} />
        </NavListLink>
        <Menu>
          <MenuTrigger render={<NavListAction showOn="hover" aria-label="Actions" />}>
            +
          </MenuTrigger>
          <MenuContent>
            <MenuItem>Rename</MenuItem>
          </MenuContent>
        </Menu>
        <NavListSubTrigger label="Show projects" />
        <NavListSub>
          <NavListItem>
            <NavListLink href="#apollo">Apollo</NavListLink>
          </NavListItem>
          <NavListItem>
            <NavListLink href="#gemini">Gemini</NavListLink>
          </NavListItem>
        </NavListSub>
      </NavListItem>
      <NavListGroup label="Nothing in here">{[]}</NavListGroup>
      <NavListItem>
        <NavListLink href="#help">{icon}Help</NavListLink>
      </NavListItem>
    </NavList>
  );
}

function App() {
  const [collapsed, setCollapsed] = useState(false);
  // By a key, as a sidebar does it, so that the focus stays where it is.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "b" && setCollapsed((is) => !is);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  return (
    <div style={{ margin: "40px 200px", width: 240 }}>
      <Example collapsed={collapsed} />
    </div>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
