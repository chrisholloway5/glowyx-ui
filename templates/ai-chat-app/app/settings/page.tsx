import { SettingsView } from "@/components/settings-view";
import { SheetPage } from "@/components/sheet-page";
import { WithoutScripts } from "@/components/without-scripts";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.settings);

export default function SettingsPage() {
  return (
    <SheetPage
      title={pages.settings.title}
      intro="They count from the next question on, in this browser."
    >
      <WithoutScripts>
        Your browser keeps the settings, and a script has to put them there.
      </WithoutScripts>
      <div className="noscript:hidden">
        <SettingsView />
      </div>
    </SheetPage>
  );
}
