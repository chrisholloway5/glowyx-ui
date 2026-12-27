"use client";

import {
  MenuLinkItem,
  MenuSeparator,
  UserMenu,
  UserMenuContent,
  UserMenuHeader,
  UserMenuSignOut,
  UserMenuTrigger,
} from "glowyx-ui";
import { CreditCard, Settings, UserRound } from "lucide-react";

const portrait = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#c7d2fe"/><circle cx="48" cy="38" r="16" fill="#4338ca"/><path d="M16 96c0-20 14-34 32-34s32 14 32 34z" fill="#4338ca"/></svg>',
)}`;

/** Stands for a server that takes a moment. */
const signOut = () => new Promise<void>((resolve) => setTimeout(resolve, 1200));

export default function UserMenuBasic() {
  return (
    <header className="flex w-full max-w-lg items-center justify-between gap-4 rounded-lg border border-border px-4 py-2">
      <span className="font-semibold">Field Notes</span>
      <UserMenu name="Ada Berg" email="ada.berg@example.com" image={portrait}>
        <UserMenuTrigger />
        <UserMenuContent>
          <UserMenuHeader />
          <MenuSeparator />
          <MenuLinkItem href="#profile">
            <UserRound /> Profile
          </MenuLinkItem>
          <MenuLinkItem href="#plan">
            <CreditCard /> Plan and bills
          </MenuLinkItem>
          <MenuLinkItem href="#settings">
            <Settings /> Settings
          </MenuLinkItem>
          <MenuSeparator />
          <UserMenuSignOut onSignOut={signOut} />
        </UserMenuContent>
      </UserMenu>
    </header>
  );
}
