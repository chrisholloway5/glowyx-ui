import { Thanks } from "@/components/thanks";
import { pages } from "@/content/pages";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.thanks);

export default function ThanksPage() {
  return <Thanks />;
}
