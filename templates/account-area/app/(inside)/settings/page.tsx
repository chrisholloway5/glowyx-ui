import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.settings);

/** The layout shows the list of all settings at this address, and needs nothing in it. */
export default function SettingsPage() {
  return null;
}
