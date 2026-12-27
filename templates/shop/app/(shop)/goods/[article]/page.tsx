import { notFound } from "next/navigation";
import { ArticleBuy } from "@/components/article-buy";
import { Facts } from "@/components/facts";
import { ProductDetails } from "@/components/product-details/product-details";
import { ProductReviews } from "@/components/product-reviews/product-reviews";
import { Wall } from "@/components/wall";
import { WallShelf } from "@/components/wall-shelf";
import { articleWords } from "@/content/article-words";
import { articles } from "@/content/goods";
import { pages, shelfPage, site } from "@/content/pages";
import { goodsPage } from "@/content/site";
import { articleFacts, shopFacts, wayTo } from "@/lib/facts";
import { articleOf, newSince, reviewsFor, thumbOf, toProduct, toShelf } from "@/lib/goods";
import { metadataOf } from "@/lib/metadata";

interface Params {
  params: Promise<{ article: string }>;
}

export const dynamicParams = false;
export const generateStaticParams = () => articles.map(({ slug }) => ({ article: slug }));

export async function generateMetadata({ params }: Params) {
  const page = goodsPage((await params).article);
  return page && metadataOf(page);
}

export default async function Good({ params }: Params) {
  const article = articleOf((await params).article);
  const page = article && goodsPage(article.slug);
  const wall = article && shelfPage(article.department);
  if (!article || !page || !wall) notFound();
  const product = toProduct(article);
  const reviews = reviewsFor(article.slug);
  const trail = [
    { label: site.name, href: pages.home.href },
    { label: wall.title, href: wall.href },
    { label: article.name },
  ];
  return (
    <>
      <Facts sheets={[wayTo(trail), articleFacts(article, page), shopFacts()]} />
      <Wall of={article.department}>
        <ArticleBuy
          product={product}
          tax={article.tax}
          unit={article.unit}
          thumbs={Object.fromEntries(
            article.kinds.map((kind) => [kind.id, thumbOf(article, kind)]),
          )}
          trail={trail}
        />
      </Wall>
      <ProductDetails
        spacing="sm"
        title={articleWords.story(article.name)}
        story={[article.short, ...article.story]}
        groups={[{ title: articleWords.facts, facts: article.facts }]}
        care={article.care}
      />
      {reviews.length > 0 && (
        <ProductReviews
          id="reviews"
          spacing="sm"
          reviews={reviews}
          distribution={product.distribution}
        />
      )}
      <Wall of={article.department} className="@container">
        <WallShelf
          newSince={newSince}
          spacing="sm"
          title={articleWords.goesWith.title}
          description={articleWords.goesWith.text}
          more={{ label: articleWords.sameWall(wall.title), href: wall.href }}
          products={article.goesWith.flatMap((slug) => articleOf(slug) ?? []).map(toShelf)}
        />
      </Wall>
    </>
  );
}
