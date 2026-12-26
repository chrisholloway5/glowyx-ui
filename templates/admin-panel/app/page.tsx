import type { Metadata } from "next";
import { Start } from "@/components/start";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata: Metadata = metadataOf(pages.start);

export default Start;
