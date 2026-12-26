import { PageHead } from "@/components/page-head";
import { TheCard } from "@/components/the-card";
import { pages } from "@/content/site";
import { menu } from "@/content/words";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.menu);

export default function Menu() {
  return (
    <>
      <PageHead title={pages.menu.title} text={menu.text} />
      <TheCard />
    </>
  );
}
