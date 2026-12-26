import type { Metadata } from "next";
import { SettingsPage } from "@/components/settings";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata: Metadata = metadataOf(pages.settings);

export default SettingsPage;
