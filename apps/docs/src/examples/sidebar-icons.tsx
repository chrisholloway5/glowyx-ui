import {
  Avatar,
  AvatarFallback,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  NavList,
  NavListBadge,
  NavListIcon,
  NavListItem,
  NavListLink,
  NavListSub,
  NavListSubTrigger,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "glowyx-ui";
import { CalendarDays, ChevronsUpDown, FolderClosed, Inbox, Sprout } from "lucide-react";

export default function SidebarIcons() {
  return (
    <SidebarProvider
      defaultOpen={false}
      className="h-96 min-h-0 overflow-clip rounded-lg border border-border"
    >
      <Sidebar folds="icons" label="Garden planner">
        <SidebarHeader>
          <div className="flex h-9 items-center gap-2.5 font-semibold text-sm">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-primary text-primary-foreground">
              <Sprout aria-hidden="true" className="size-5" />
            </span>
            {/* What has no room beside the icons hides while the sidebar is folded. */}
            <span className="truncate group-data-folded/sidebar:hidden">Allotment 14</span>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <NavList label="Pages">
            <NavListItem>
              <NavListLink href="#" current>
                <NavListIcon>
                  <CalendarDays />
                </NavListIcon>
                Sowing calendar
              </NavListLink>
            </NavListItem>
            <NavListItem>
              <NavListLink href="#">
                <NavListIcon>
                  <Inbox />
                </NavListIcon>
                Messages
                <NavListBadge value={3} label="3 unread" />
              </NavListLink>
            </NavListItem>
            <NavListItem value="beds">
              <NavListSubTrigger>
                <NavListIcon>
                  <FolderClosed />
                </NavListIcon>
                Beds
              </NavListSubTrigger>
              <NavListSub>
                {["North bed", "Greenhouse", "Herb spiral"].map((bed) => (
                  <NavListItem key={bed}>
                    <NavListLink href="#">{bed}</NavListLink>
                  </NavListItem>
                ))}
              </NavListSub>
            </NavListItem>
          </NavList>
        </SidebarContent>
        <SidebarFooter>
          <Menu>
            <MenuTrigger className="flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-sm text-start text-sm hover:bg-muted focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring group-data-folded/sidebar:w-9 group-data-folded/sidebar:justify-center">
              <Avatar size="sm">
                <AvatarFallback>MO</AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1 truncate group-data-folded/sidebar:sr-only">
                Mira Okafor
              </span>
              <ChevronsUpDown
                aria-hidden="true"
                className="me-2 size-4 text-muted-foreground group-data-folded/sidebar:hidden"
              />
            </MenuTrigger>
            <MenuContent side="top" align="start">
              <MenuItem>Your profile</MenuItem>
              <MenuItem>Sign out</MenuItem>
            </MenuContent>
          </Menu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
      <main className="min-w-0 flex-1 overflow-y-auto p-4">
        <div className="flex items-center gap-2">
          <SidebarTrigger size="sm" className="-ms-2" />
          <h3 className="font-semibold text-lg">Sowing calendar</h3>
        </div>
        <p className="mt-3 max-w-prose text-muted-foreground text-sm">
          Broad beans can go out this week. Keep the fleece at hand until the nights are milder.
        </p>
      </main>
    </SidebarProvider>
  );
}
