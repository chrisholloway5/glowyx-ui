import type { Metadata } from "next";
import { NewProduct } from "@/components/new-product";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata: Metadata = metadataOf(pages.newProduct);

export default NewProduct;
