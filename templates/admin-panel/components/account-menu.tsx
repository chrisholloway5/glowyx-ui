"use client";

import {
  MenuItem,
  MenuLinkItem,
  MenuSeparator,
  UserMenu,
  UserMenuContent,
  UserMenuHeader,
  UserMenuTheme,
  UserMenuTrigger,
  useTheme,
} from "glowyx-ui";
import { Keyboard, Settings2 } from "lucide-react";
import { pages } from "@/content/site";
import { useMe } from "@/lib/use-me";

/**
 * Who is signed in. There is no "Sign out" here, since the sample has nobody to sign out: put
 * `UserMenuSignOut` below the last line once your server knows who is there.
 */
export function AccountMenu({ onKeys }: { onKeys: () => void }) {
  const me = useMe();
  const { mode, setMode } = useTheme();
  return (
    <UserMenu name={me.name} email={me.email}>
      <UserMenuTrigger size="sm" />
      <UserMenuContent className="min-w-68">
        <UserMenuHeader />
        <MenuSeparator />
        {me.may("settings") && (
          <MenuLinkItem href={pages.settings.href}>
            <Settings2 /> {pages.settings.title}
          </MenuLinkItem>
        )}
        <MenuItem onClick={onKeys}>
          <Keyboard /> Keys
        </MenuItem>
        <UserMenuTheme value={mode} onValueChange={setMode} />
      </UserMenuContent>
    </UserMenu>
  );
}
