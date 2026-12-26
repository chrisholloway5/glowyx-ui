"use client";

import {
  MenuLinkItem,
  MenuSeparator,
  NavList,
  NavListIcon,
  NavListItem,
  NavListLink,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  UserMenu,
  UserMenuContent,
  UserMenuHeader,
  UserMenuSignOut,
  UserMenuTrigger,
} from "glowyx-ui";
import { CalendarDays, Inbox, Settings, Sprout, UserRound } from "lucide-react";

const signOut = () => new Promise<void>((resolve) => setTimeout(resolve, 1200));

export default function UserMenuSidebar() {
  return (
    <SidebarProvider className="h-96 min-h-0 overflow-clip rounded-lg border border-border">
      <Sidebar folds="icons" label="Garden planner">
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
                  <Sprout />
                </NavListIcon>
                Beds
              </NavListLink>
            </NavListItem>
            <NavListItem>
              <NavListLink href="#">
                <NavListIcon>
                  <Inbox />
                </NavListIcon>
                Messages
              </NavListLink>
            </NavListItem>
          </NavList>
        </SidebarContent>
        <SidebarFooter>
          <UserMenu
            name="Mira Okafor"
            email="mira.okafor@allotment-14.example.com"
            mark={<span className="bg-success" />}
            markLabel="Online"
          >
            {/* Folds to its picture together with the sidebar. */}
            <UserMenuTrigger variant="row" />
            <UserMenuContent>
              <UserMenuHeader />
              <MenuSeparator />
              <MenuLinkItem href="#profile">
                <UserRound /> Profile
              </MenuLinkItem>
              <MenuLinkItem href="#settings">
                <Settings /> Settings
              </MenuLinkItem>
              <MenuSeparator />
              <UserMenuSignOut onSignOut={signOut} />
            </UserMenuContent>
          </UserMenu>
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
