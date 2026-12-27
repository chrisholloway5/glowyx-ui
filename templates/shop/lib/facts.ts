import { type Page, pages, site } from "@/content/pages";
import { countries, ownCurrency, returnDays } from "@/content/shop";
import type { Article } from "./article";
import { fileOf, kindWords, toShelf } from "./goods";

/** The sheets for search engines. A price that differs from the one on the page gets a shop thrown out, so both come from the article. */

const whole = (href: string) => new URL(href, site.url).href;

/** The way to a page, as it stands above it. */
export const wayTo = (steps: readonly { label: string; href?: string }[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: steps.map(({ label, href }, at) => ({
    "@type": "ListItem",
    position: at + 1,
    name: label,
    ...(href && { item: whole(href) }),
  })),
});

/** Who sells. */
export const shopFacts = () => ({
  "@type": "OnlineStore",
  "@id": `${site.url}/#shop`,
  name: site.name,
  description: site.description,
  url: whole(pages.home.href),
  email: site.email,
  telephone: site.phone,
  address: {
    "@type": "PostalAddress",
    streetAddress: site.address.lines.join(", "),
    postalCode: site.address.postcode,
    addressLocality: site.address.city,
    addressCountry: site.address.country,
  },
  hasMerchantReturnPolicy: {
    "@type": "MerchantReturnPolicy",
    applicableCountry: countries.map(({ code }) => code),
    returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
    merchantReturnDays: returnDays,
    returnFees: "https://schema.org/FreeReturn",
    merchantReturnLink: whole(pages.delivery.href),
  },
});

/** The search of the shop, which some search engines offer below its name. */
export const searchFacts = () => ({
  "@type": "WebSite",
  name: site.name,
  url: whole(pages.home.href),
  potentialAction: {
    "@type": "SearchAction",
    target: `${whole(pages.shelves.href)}?q={query}`,
    "query-input": "required name=query",
  },
});

const offerOf =
  ({ kinds }: Article, page: Page) =>
  (kind: Article["kinds"][number]) => ({
    "@type": "Offer",
    sku: kind.id,
    ...(kinds.length > 1 && { name: kindWords(kind) }),
    price: kind.price,
    priceCurrency: ownCurrency,
    availability: `https://schema.org/${kind.stock > 0 ? "InStock" : "OutOfStock"}`,
    itemCondition: "https://schema.org/NewCondition",
    url: whole(page.href),
    seller: { "@id": `${site.url}/#shop` },
  });

/** An article with the price and the stock of each kind. */
export function articleFacts(article: Article, page: Page) {
  const { rating, reviews, maker } = toShelf(article);
  return {
    "@type": "Product",
    name: article.name,
    description: article.short,
    url: whole(page.href),
    image: (["wall", "near"] as const).map((kind) =>
      whole(fileOf(article, article.kinds[0]?.options.Colour, kind)),
    ),
    sku: article.kinds[0]?.id,
    brand: { "@type": "Brand", name: site.name },
    ...(article.maker !== "house" && { manufacturer: { "@type": "Person", name: maker } }),
    offers: article.kinds.map(offerOf(article, page)),
    ...(rating && {
      aggregateRating: { "@type": "AggregateRating", ratingValue: rating, reviewCount: reviews },
    }),
  };
}
