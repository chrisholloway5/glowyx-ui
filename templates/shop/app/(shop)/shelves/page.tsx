import { ShelfList } from "@/components/shelf-list";
import { Wall } from "@/components/wall";
import { articles } from "@/content/goods";
import { listWords } from "@/content/lists";
import { pages } from "@/content/pages";
import { inThePage } from "@/content/shop";
import { newSince, toShelf } from "@/lib/goods";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.shelves);

export default function Shelves() {
  return (
    <Wall className="@container">
      <ShelfList
        headingLevel={1}
        newSince={newSince}
        title={pages.shelves.title}
        description={listWords.all}
        products={articles.slice(0, inThePage).map(toShelf)}
        total={articles.length}
        file="all"
      />
    </Wall>
  );
}
