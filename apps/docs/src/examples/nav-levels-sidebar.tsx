"use client";

import {
  NavLevels,
  NavLevelsBack,
  NavLevelsLink,
  NavLevelsList,
  NavLevelsPanel,
  NavLevelsTitle,
  NavLevelsTrigger,
} from "glowyx-ui";
import { Bell, CreditCard, FolderKanban, House, Inbox, Settings, User, Users } from "lucide-react";
import { type MouseEvent, useState } from "react";

export default function NavLevelsSidebar() {
  const [path, setPath] = useState("/inbox");

  // Stands for your router, so that the example stays on this page.
  function follow(event: MouseEvent<HTMLElement>) {
    const href = (event.target as Element).closest("a")?.getAttribute("href");
    if (!href) return;
    event.preventDefault();
    setPath(href);
  }

  return (
    <div className="flex h-72 w-full overflow-hidden rounded-md border border-border">
      <div className="w-full bg-card p-2 sm:w-52 sm:shrink-0 sm:border-border sm:border-e">
        <NavLevels label="Main menu" path={path} onClick={follow}>
          <NavLevelsPanel>
            <NavLevelsList>
              <NavLevelsLink href="/" match="exact" icon={<House />}>
                Home
              </NavLevelsLink>
              <NavLevelsLink href="/inbox" icon={<Inbox />}>
                Inbox
              </NavLevelsLink>
              <NavLevelsLink href="/projects" icon={<FolderKanban />}>
                Projects
              </NavLevelsLink>
              <NavLevelsTrigger value="/settings" icon={<Settings />}>
                Settings
              </NavLevelsTrigger>
            </NavLevelsList>
          </NavLevelsPanel>
          <NavLevelsPanel value="/settings">
            <NavLevelsBack />
            <NavLevelsTitle>Settings</NavLevelsTitle>
            <NavLevelsList>
              <NavLevelsLink href="/settings/profile" icon={<User />}>
                Profile
              </NavLevelsLink>
              <NavLevelsLink href="/settings/notifications" icon={<Bell />}>
                Notifications
              </NavLevelsLink>
              <NavLevelsLink href="/settings/team" icon={<Users />}>
                Team
              </NavLevelsLink>
              <NavLevelsLink href="/settings/billing" icon={<CreditCard />}>
                Billing
              </NavLevelsLink>
            </NavLevelsList>
          </NavLevelsPanel>
        </NavLevels>
      </div>
      <p className="min-w-0 p-4 text-muted-foreground text-sm max-sm:hidden">You are on {path}</p>
    </div>
  );
}
