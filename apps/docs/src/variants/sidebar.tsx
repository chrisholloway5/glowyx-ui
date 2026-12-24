import {
  NavList,
  NavListIcon,
  NavListItem,
  NavListLink,
  Sidebar,
  SidebarContent,
  SidebarProvider,
} from "glowyx-ui";
import { House, Inbox, Users } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type sidebar from "../content/items/sidebar.ts";

const pages = [
  { name: "Home", icon: House },
  { name: "Inbox", icon: Inbox },
  { name: "People", icon: Users },
];

export default function SidebarVariant({ variant, side, state }: CombinationOf<typeof sidebar>) {
  const column = (
    <Sidebar variant={variant} folds="icons" side={side} width="8rem" label="App">
      <SidebarContent>
        <NavList label="Pages" size="sm">
          {pages.map(({ name, icon: Icon }) => (
            <NavListItem key={name}>
              <NavListLink href="#" current={name === "Inbox"}>
                <NavListIcon>
                  <Icon />
                </NavListIcon>
                {name}
              </NavListLink>
            </NavListItem>
          ))}
        </NavList>
      </SidebarContent>
    </Sidebar>
  );
  return (
    <SidebarProvider
      hotkey={null}
      defaultOpen={state === "open"}
      className="h-44 min-h-0 w-64 max-w-full overflow-clip rounded-lg border border-border"
    >
      {side === "start" && column}
      <main className="min-w-0 flex-1 p-3 text-sm">Page</main>
      {side === "end" && column}
    </SidebarProvider>
  );
}
