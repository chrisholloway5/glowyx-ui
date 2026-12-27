import type { Metadata } from "next";
import { Customers } from "@/components/customers";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata: Metadata = metadataOf(pages.customers);

export default Customers;
