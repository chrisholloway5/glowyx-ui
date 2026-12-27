import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";
import { CardPage } from "@/stand-in/card-page";

export const metadata = { ...metadataOf(pages.sampleCard), robots: { index: false } };

/** Delete it with the folder stand-in. */
export default CardPage;
