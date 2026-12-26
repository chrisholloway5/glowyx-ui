import { SettingsView } from "@/components/settings-view";
import { SheetPage } from "@/components/sheet-page";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.settings);

export default function SettingsPage() {
  return (
    <SheetPage
      title={pages.settings.title}
      intro="They count from the next question on, in this browser."
    >
      <SettingsView />
    </SheetPage>
  );
}
