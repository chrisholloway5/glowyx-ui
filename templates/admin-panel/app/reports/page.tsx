import type { Metadata } from "next";
import { ReportPage } from "@/components/report";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata: Metadata = metadataOf(pages.report);

export default ReportPage;
