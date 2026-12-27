import { notFound } from "next/navigation";
import { ShelfList } from "@/components/shelf-list";
import { Wall } from "@/components/wall";
import { articles } from "@/content/goods";
import { pages, shelfPage, site } from "@/content/pages";
import { departments, inThePage } from "@/content/shop";
import { newSince, toShelf } from "@/lib/goods";
import { metadataOf } from "@/lib/metadata";

interface Params {
  params: Promise<{ department: string }>;
}

export const dynamicParams = false;
export const generateStaticParams = () => departments.map(({ id }) => ({ department: id }));

export async function generateMetadata({ params }: Params) {
  const page = shelfPage((await params).department);
  return page && metadataOf(page);
}

export default async function Shelf({ params }: Params) {
  const { department: id } = await params;
  const department = departments.find((each) => each.id === id);
  if (!department) notFound();
  const goods = articles.filter((article) => article.department === department.id);
  return (
    <Wall of={department.id} className="@container">
      <ShelfList
        headingLevel={1}
        newSince={newSince}
        title={department.name}
        description={department.text}
        trail={[
          { label: site.name, href: pages.home.href },
          { label: pages.shelves.title, href: pages.shelves.href },
          { label: department.name },
        ]}
        products={goods.slice(0, inThePage).map(toShelf)}
        total={goods.length}
        file={department.id}
      />
    </Wall>
  );
}
