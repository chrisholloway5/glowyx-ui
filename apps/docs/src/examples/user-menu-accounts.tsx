"use client";

import {
  Avatar,
  AvatarFallback,
  initialsOf,
  MenuContent,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubTrigger,
  UserMenu,
  UserMenuContent,
  UserMenuHeader,
  UserMenuSignOut,
  UserMenuTrigger,
} from "glowyx-ui";
import { ArrowLeftRight, Plus } from "lucide-react";
import { useState } from "react";

const accounts = [
  { name: "Nora Lind", email: "nora@example.com" },
  { name: "Nora Lind", email: "nora.lind@bakery.example.com" },
] as const;

type Email = (typeof accounts)[number]["email"];

const signOut = () => new Promise<void>((resolve) => setTimeout(resolve, 1200));

export default function UserMenuAccounts() {
  const [email, setEmail] = useState<Email>("nora@example.com");
  const account = accounts.find((each) => each.email === email);
  return (
    <header className="flex w-full max-w-lg items-center justify-between gap-4 rounded-lg border border-border px-4 py-2">
      <span className="font-semibold">Field Notes</span>
      <UserMenu {...account}>
        <UserMenuTrigger />
        <UserMenuContent>
          <UserMenuHeader />
          <MenuSeparator />
          <MenuSub>
            <MenuSubTrigger>
              <ArrowLeftRight /> Other account
            </MenuSubTrigger>
            <MenuContent className="max-w-72">
              <MenuRadioGroup<Email> value={email} onValueChange={setEmail} aria-label="Accounts">
                {accounts.map((each) => (
                  <MenuRadioItem key={each.email} value={each.email} closeOnClick>
                    <Avatar size="xs" aria-hidden="true">
                      <AvatarFallback>{initialsOf(each.name)}</AvatarFallback>
                    </Avatar>
                    {each.email}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
              <MenuSeparator />
              <MenuItem>
                <Plus /> Add an account
              </MenuItem>
            </MenuContent>
          </MenuSub>
          <MenuSeparator />
          <UserMenuSignOut onSignOut={signOut} />
        </UserMenuContent>
      </UserMenu>
    </header>
  );
}
