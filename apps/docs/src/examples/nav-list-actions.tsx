import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  NavList,
  NavListAction,
  NavListIcon,
  NavListItem,
  NavListLink,
} from "glowyx-ui";
import { Ellipsis, Folder } from "lucide-react";

const projects = ["Harbour lights", "Winter catalogue", "Museum audio guide"];

export default function NavListActions() {
  return (
    <NavList label="Projects" className="max-w-64">
      {projects.map((name, i) => (
        <NavListItem key={name}>
          <NavListLink href="#" current={i === 0}>
            <NavListIcon>
              <Folder />
            </NavListIcon>
            {name}
          </NavListLink>
          <Menu>
            <MenuTrigger
              render={<NavListAction showOn="hover" aria-label={`Actions for ${name}`} />}
            >
              <Ellipsis />
            </MenuTrigger>
            <MenuContent align="end">
              <MenuItem>Rename</MenuItem>
              <MenuItem>Share</MenuItem>
              <MenuSeparator />
              <MenuItem variant="destructive">Delete</MenuItem>
            </MenuContent>
          </Menu>
        </NavListItem>
      ))}
    </NavList>
  );
}
