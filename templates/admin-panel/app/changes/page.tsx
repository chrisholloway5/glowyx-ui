import type { Metadata } from "next";
import { Changes } from "@/components/changes";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata: Metadata = metadataOf(pages.changes);

export default Changes;
