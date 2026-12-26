import type { Metadata } from "next";
import { Products } from "@/components/products";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata: Metadata = metadataOf(pages.products);

export default Products;
