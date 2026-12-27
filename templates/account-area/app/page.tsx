import { Front } from "@/components/front";
import { Terrace } from "@/components/terrace";
import { pages, site } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = {
  ...metadataOf(pages.start),
  title: { absolute: `${site.name}: who has the key?` },
};

export default function StartPage() {
  return (
    <Front>
      <Terrace />
    </Front>
  );
}
