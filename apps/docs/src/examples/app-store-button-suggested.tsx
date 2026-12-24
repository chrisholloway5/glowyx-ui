import { AppStoreButton, AppStoreButtons } from "glowyx-ui";
import { LaptopIcon } from "lucide-react";

export default function AppStoreButtonSuggested() {
  return (
    <AppStoreButtons suggest>
      <AppStoreButton
        href="#mac"
        title="macOS"
        icon={<LaptopIcon />}
        system="macos"
        variant="soft"
      />
      <AppStoreButton
        href="#windows"
        title="Windows"
        platform="desktop"
        system="windows"
        variant="soft"
      />
      <AppStoreButton
        href="#linux"
        title="Linux"
        platform="terminal"
        system="linux"
        variant="soft"
        badge="Beta"
      />
      <AppStoreButton title="Android" platform="phone" system="android" />
    </AppStoreButtons>
  );
}
