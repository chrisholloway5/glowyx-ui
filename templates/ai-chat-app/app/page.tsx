import type { Metadata } from "next";
import { Start } from "@/components/start";
import { pages, site } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata: Metadata = {
  ...metadataOf(pages.start),
  title: { absolute: `${site.name}: ${pages.start.title}` },
};

export default Start;
