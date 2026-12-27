"use client";

import { Button, Menu, MenuContent, MenuItem, MenuTrigger, useInstallPrompt } from "glowyx-ui";
import { DownloadIcon, SettingsIcon } from "lucide-react";

export default function UseInstallPromptMenu() {
  const { status, install } = useInstallPrompt();

  return (
    <div className="flex w-full max-w-md items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 text-card-foreground">
      <p className="font-medium">Northfield Library</p>
      <Menu>
        <MenuTrigger render={<Button variant="outline" size="sm" />}>More</MenuTrigger>
        <MenuContent>
          <MenuItem>
            <SettingsIcon />
            Settings
          </MenuItem>
          {/* Only while the browser has an offer to make. */}
          {status === "ready" && (
            <MenuItem onClick={install}>
              <DownloadIcon />
              Install the app
            </MenuItem>
          )}
        </MenuContent>
      </Menu>
    </div>
  );
}
