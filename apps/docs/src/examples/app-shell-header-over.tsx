import {
  AppShell,
  AppShellBody,
  AppShellHeader,
  AppShellMain,
  Button,
  NavList,
  NavListIcon,
  NavListItem,
  NavListLink,
  Sidebar,
  SidebarContent,
  SidebarTrigger,
} from "glowyx-ui";
import { CalendarDays, Leaf, MapPin, Sprout } from "lucide-react";

const pages = [
  { name: "Beds", icon: Sprout },
  { name: "Calendar", icon: CalendarDays },
  { name: "Map", icon: MapPin },
];

const beds = [
  { name: "North bed", what: "Runner beans, squash" },
  { name: "Greenhouse", what: "Tomatoes, basil" },
  { name: "Long border", what: "Foxgloves, geraniums" },
  { name: "Orchard", what: "Three apples, one quince" },
];

export default function AppShellHeaderOver() {
  return (
    <AppShell layout="header-first" scroll="main" className="h-96 rounded-lg border border-border">
      <AppShellHeader>
        <SidebarTrigger />
        <span className="flex min-w-0 flex-1 items-center gap-2 font-semibold">
          <Leaf aria-hidden="true" className="size-4.5 shrink-0 text-primary max-sm:hidden" />
          <span className="truncate">Garden</span>
        </span>
        <Button size="sm">Add a bed</Button>
      </AppShellHeader>
      <AppShellBody>
        <Sidebar label="Garden" folds="icons" width="12rem">
          <SidebarContent>
            <NavList label="Pages">
              {pages.map(({ name, icon: Icon }) => (
                <NavListItem key={name}>
                  <NavListLink href="#" current={name === "Beds"}>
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
        <AppShellMain label="Beds">
          <h3 className="font-semibold text-lg">Beds</h3>
          <ul className="mt-4 grid gap-3 lg:grid-cols-2">
            {beds.map(({ name, what }) => (
              <li key={name} className="rounded-lg border border-border bg-card p-4 text-sm">
                <p className="font-medium">{name}</p>
                <p className="mt-1 text-muted-foreground">{what}</p>
              </li>
            ))}
          </ul>
        </AppShellMain>
      </AppShellBody>
    </AppShell>
  );
}
