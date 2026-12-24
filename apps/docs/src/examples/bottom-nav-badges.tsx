"use client";

import { BottomNav, BottomNavItem } from "glowyx-ui";
import { Bell, House, Inbox, Search, UserRound } from "lucide-react";

export default function BottomNavBadges() {
  return (
    <div className="w-full max-w-xs overflow-hidden rounded-2xl border border-border">
      <BottomNav defaultValue="home" position="static" hideFrom={null} className="border-t-0">
        <BottomNavItem
          value="home"
          label="Home"
          icon={<House />}
          currentIcon={
            <House fill="currentColor" className="[&_path:first-of-type]:stroke-background" />
          }
        />
        <BottomNavItem value="search" label="Search" icon={<Search />} />
        <BottomNavItem
          value="inbox"
          label="Inbox"
          icon={<Inbox />}
          badge={4}
          badgeLabel="4 unread messages"
        />
        <BottomNavItem value="alerts" label="Alerts" icon={<Bell />} badge />
        <BottomNavItem value="you" label="You" icon={<UserRound />} />
      </BottomNav>
    </div>
  );
}
