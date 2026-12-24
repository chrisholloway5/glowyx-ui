import {
  NavList,
  NavListIcon,
  NavListItem,
  NavListLink,
  Sidebar,
  SidebarContent,
  SidebarProvider,
  SidebarTrigger,
} from "glowyx-ui";
import { Compass, Heart, Map as MapIcon, Route } from "lucide-react";

const pages = [
  { name: "Explore", icon: Compass },
  { name: "Routes", icon: Route },
  { name: "Saved places", icon: Heart },
  { name: "Offline maps", icon: MapIcon },
];

export default function SidebarFloating() {
  return (
    <SidebarProvider className="h-80 min-h-0 overflow-clip rounded-lg border border-border">
      {/* Fold it, then rest the pointer at the edge: it comes back over the page. */}
      <Sidebar variant="floating" peek label="Walks" width="14rem">
        <SidebarContent>
          <NavList label="Pages">
            {pages.map(({ name, icon: Icon }) => (
              <NavListItem key={name}>
                <NavListLink href="#" current={name === "Routes"}>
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
      <main className="min-w-0 flex-1 overflow-y-auto p-4">
        <div className="flex items-center gap-2">
          <SidebarTrigger size="sm" className="-ms-2" />
          <h3 className="font-semibold text-lg">Routes</h3>
        </div>
        <p className="mt-3 max-w-prose text-muted-foreground text-sm">
          Eleven kilometres along the ridge, with one steep climb before the hut.
        </p>
      </main>
    </SidebarProvider>
  );
}
