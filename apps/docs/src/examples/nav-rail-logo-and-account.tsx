import {
  Avatar,
  AvatarFallback,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  NavRail,
  NavRailContent,
  NavRailFooter,
  NavRailHeader,
  NavRailItem,
  SidebarProvider,
  SidebarTrigger,
} from "glowyx-ui";
import { CalendarClock, LayoutGrid, PawPrint, Pill, Settings } from "lucide-react";

export default function NavRailLogoAndAccount() {
  return (
    <SidebarProvider className="h-110 min-h-0 overflow-clip rounded-lg border border-border">
      <NavRail label="Animal clinic" size="lg" labels="tooltip">
        <NavRailHeader>
          <span className="flex size-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <PawPrint aria-hidden="true" className="size-5.5" />
          </span>
        </NavRailHeader>
        <NavRailContent>
          <NavRailItem href="#" label="Overview" icon={<LayoutGrid />} current />
          <NavRailItem href="#" label="Appointments" icon={<CalendarClock />} badge={3} />
          <NavRailItem href="#" label="Medicines" icon={<Pill />} />
          {/* Without an icon it shows two letters. */}
          <NavRailItem href="#" label="Reports" />
        </NavRailContent>
        <NavRailFooter>
          <NavRailItem href="#" label="Settings" icon={<Settings />} />
          <Menu>
            <MenuTrigger
              aria-label="EN, your account"
              className="cursor-pointer rounded-full focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              <Avatar>
                <AvatarFallback>EN</AvatarFallback>
              </Avatar>
            </MenuTrigger>
            <MenuContent side="right" align="end">
              <MenuItem>Your profile</MenuItem>
              <MenuItem>Sign out</MenuItem>
            </MenuContent>
          </Menu>
        </NavRailFooter>
      </NavRail>
      <main className="min-w-0 flex-1 overflow-y-auto p-6">
        <div className="flex items-center gap-2">
          <SidebarTrigger size="sm" className="-ms-2" />
          <h3 className="font-semibold text-lg">Overview</h3>
        </div>
        <p className="mt-3 max-w-prose text-muted-foreground text-sm">
          Two operations this morning, and the waiting room is full until noon.
        </p>
      </main>
    </SidebarProvider>
  );
}
