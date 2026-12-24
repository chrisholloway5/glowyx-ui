import {
  AppShell,
  AppShellBody,
  AppShellHeader,
  AppShellMain,
  NavList,
  NavListItem,
  NavListLink,
  Sidebar,
  SidebarContent,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type appShell from "../content/items/app-shell.ts";

export default function AppShellVariant({ layout, sidebar }: CombinationOf<typeof appShell>) {
  return (
    <AppShell
      layout={layout}
      scroll="main"
      headerHeight={10}
      hotkey={null}
      skipLabel={null}
      className="h-44 w-72 max-w-full rounded-lg border border-border"
    >
      <AppShellHeader className="text-sm">Orders</AppShellHeader>
      <AppShellBody>
        <Sidebar variant={sidebar} width="7rem" label="Shop">
          <SidebarContent>
            <NavList label="Pages" size="sm">
              {["Orders", "People"].map((name) => (
                <NavListItem key={name}>
                  <NavListLink href="#" current={name === "Orders"}>
                    {name}
                  </NavListLink>
                </NavListItem>
              ))}
            </NavList>
          </SidebarContent>
        </Sidebar>
        <AppShellMain padding={3} className="text-sm">
          Page
        </AppShellMain>
      </AppShellBody>
    </AppShell>
  );
}
