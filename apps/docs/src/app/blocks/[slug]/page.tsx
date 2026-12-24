import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { blocks } from "../../../blocks";
import { blockDocs } from "../../../content/blocks";

type Params = Promise<{ slug: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return blockDocs.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const doc = blockDocs.find((entry) => entry.slug === slug);
  if (!doc) notFound();
  return { title: `${doc.title}, full page`, description: doc.description };
}

/** A block alone, at the visitor's width, as it would be in an app. */
export default async function FullPageBlock({ params }: { params: Params }) {
  const Block = blocks[(await params).slug];
  if (!Block) notFound();
  return (
    <main id="content" tabIndex={-1} className="outline-none">
      <Block />
    </main>
  );
}
