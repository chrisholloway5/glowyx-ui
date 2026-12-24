import {
  AppShell,
  AppShellBody,
  AppShellHeader,
  AppShellMain,
  NavList,
  NavListIcon,
  NavListItem,
  NavListLink,
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarTrigger,
} from "glowyx-ui";
import { BookOpen, Package, Truck, Users } from "lucide-react";

const pages = [
  { name: "Orders", icon: Package },
  { name: "Deliveries", icon: Truck },
  { name: "Catalogue", icon: BookOpen },
  { name: "Customers", icon: Users },
];

const orders = [
  ["Mira Okafor", "3 books", "Packed"],
  ["Jonas Lind", "1 book", "Sent"],
  ["Priya Raman", "5 books", "Sent"],
  ["Tomás Vidal", "2 books", "Waiting"],
  ["Aiko Mori", "1 book", "Packed"],
  ["Lena Hartmann", "4 books", "Sent"],
];

// It is 100dvh high by itself. The height, the border and `scroll` are for this preview.
export default function AppShellBasic() {
  return (
    <AppShell scroll="main" className="h-96 rounded-lg border border-border">
      <AppShellHeader>
        <SidebarTrigger />
        <h3 className="font-semibold">Orders</h3>
      </AppShellHeader>
      <AppShellBody>
        <Sidebar label="Shop" width="13rem">
          <SidebarHeader className="px-5 pt-4 font-semibold text-sm">Harbour Books</SidebarHeader>
          <SidebarContent>
            <NavList label="Pages">
              {pages.map(({ name, icon: Icon }) => (
                <NavListItem key={name}>
                  <NavListLink href="#" current={name === "Orders"}>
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
        <AppShellMain label="Orders">
          <ul className="divide-y divide-border text-sm">
            {orders.map(([name, books, state]) => (
              <li key={name} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-4">
                <span className="font-medium">{name}</span>
                <span className="text-muted-foreground">
                  {books}, {state?.toLowerCase()}
                </span>
              </li>
            ))}
          </ul>
        </AppShellMain>
      </AppShellBody>
    </AppShell>
  );
}
