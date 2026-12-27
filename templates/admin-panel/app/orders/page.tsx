import type { Metadata } from "next";
import { Orders } from "@/components/orders";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata: Metadata = metadataOf(pages.orders);

export default Orders;
