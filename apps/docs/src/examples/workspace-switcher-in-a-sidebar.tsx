import {
  NavList,
  NavListIcon,
  NavListItem,
  NavListLink,
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  WorkspaceSwitcher,
  WorkspaceSwitcherAction,
  WorkspaceSwitcherContent,
  WorkspaceSwitcherTrigger,
} from "glowyx-ui";
import { CalendarDays, Leaf, type LucideIcon, NotebookPen, Sprout, Users } from "lucide-react";

const gardens = [
  { id: "allotment", name: "Allotment 14", detail: "Yours", image: <Sprout /> },
  { id: "school", name: "School Garden", detail: "9 people", image: <Leaf /> },
  { id: "hillside", name: "Hillside Orchard", detail: "4 people" },
];

const pages: [name: string, icon: LucideIcon][] = [
  ["Sowing calendar", CalendarDays],
  ["Diary", NotebookPen],
  ["Helpers", Users],
];

export default function WorkspaceSwitcherInASidebar() {
  return (
    <SidebarProvider className="h-96 min-h-0 overflow-clip rounded-lg border border-border">
      <Sidebar folds="icons" label="Garden planner">
        <SidebarHeader>
          {/* Folded to icons, the sidebar tells the switcher, and only the picture stays. */}
          <WorkspaceSwitcher
            items={gardens}
            defaultValue="allotment"
            labels={{ trigger: "Garden", placeholder: "Choose a garden" }}
          >
            <WorkspaceSwitcherTrigger />
            <WorkspaceSwitcherContent>
              <WorkspaceSwitcherAction>New garden</WorkspaceSwitcherAction>
            </WorkspaceSwitcherContent>
          </WorkspaceSwitcher>
        </SidebarHeader>
        <SidebarContent>
          <NavList label="Pages">
            {pages.map(([name, Icon]) => (
              <NavListItem key={name}>
                <NavListLink href="#" current={name === "Diary"}>
                  <NavListIcon>
                    <Icon />
                  </NavListIcon>
                  {name}
                </NavListLink>
              </NavListItem>
            ))}
          </NavList>
        </SidebarContent>
        <SidebarRail />
      </Sidebar>
      <main className="min-w-0 flex-1 overflow-y-auto p-4">
        <div className="flex items-center gap-2">
          <SidebarTrigger size="sm" className="-ms-2" />
          <h3 className="font-semibold text-lg">Diary</h3>
        </div>
        <p className="mt-3 max-w-prose text-muted-foreground text-sm">
          The beans came up on Tuesday. Two rows are still empty.
        </p>
      </main>
    </SidebarProvider>
  );
}
