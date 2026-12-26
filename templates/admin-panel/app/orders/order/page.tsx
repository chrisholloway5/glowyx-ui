import type { Metadata } from "next";
import { OrderPage } from "@/components/order";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata: Metadata = metadataOf(pages.order);

export default OrderPage;
