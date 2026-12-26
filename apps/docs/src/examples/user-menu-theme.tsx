"use client";

import {
  Badge,
  MenuLinkItem,
  MenuSeparator,
  ThemeProvider,
  ThemeScope,
  UserMenu,
  UserMenuContent,
  UserMenuHeader,
  UserMenuSignOut,
  UserMenuTheme,
  UserMenuTrigger,
  useTheme,
} from "glowyx-ui";
import { Settings } from "lucide-react";

const signOut = () => new Promise<void>((resolve) => setTimeout(resolve, 1200));

function Page() {
  const { mode, resolvedMode, setMode } = useTheme();
  return (
    <ThemeScope
      mode={resolvedMode}
      className="flex w-full max-w-lg items-center justify-between gap-4 rounded-lg border border-border px-4 py-2"
    >
      <span className="font-semibold">Field Notes</span>
      <UserMenu name="Jonas Frey" email="jonas.frey@example.com">
        <UserMenuTrigger />
        <UserMenuContent>
          <UserMenuHeader>
            <Badge variant="outline">Pro</Badge>
          </UserMenuHeader>
          <MenuSeparator />
          <MenuLinkItem href="#settings">
            <Settings /> Settings
          </MenuLinkItem>
          <UserMenuTheme value={mode} onValueChange={setMode} />
          <MenuSeparator />
          <UserMenuSignOut onSignOut={signOut} />
        </UserMenuContent>
      </UserMenu>
    </ThemeScope>
  );
}

export default function UserMenuThemeExample() {
  return (
    // applyTo is for this example alone: round your app, the provider changes the whole page.
    <ThemeProvider applyTo="none" storageKey="example-user-menu-theme">
      <Page />
    </ThemeProvider>
  );
}
