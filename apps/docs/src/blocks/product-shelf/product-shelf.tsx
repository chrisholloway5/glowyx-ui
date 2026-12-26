import { cn } from "cn";
import {
  Badge,
  buttonVariants,
  GoodsShelf,
  GoodsShelfGood,
  GoodsShelfItem,
  GoodsShelfName,
  GoodsShelfTag,
  MoneyProvider,
  Price,
  PriceSaving,
  ProductCard,
  ProductCardBadges,
  ProductCardBody,
  ProductCardFooter,
  ProductCardMedia,
  ProductCardMeta,
  ProductCardTitle,
  productPhotos,
  productPrice,
  ScrollRow,
  ScrollRowItem,
  ScrollRowNext,
  ScrollRowPrevious,
  ScrollRowViewport,
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
  ShopPicture,
  type ShopProduct,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  currency as ourCurrency,
  labels as ourLabels,
  locale as ourLocale,
  more as ourMore,
  newSince as ourNewSince,
  path as ourPath,
  products as ourProducts,
  text,
} from "./product-shelf-data";

export interface ProductShelfProps extends Omit<SectionProps, "title" | "children"> {
  /** Cards in a row that scrolls sideways, or things that stand on a board in their own sizes. */
  look?: "cards" | "board";
  title?: ReactNode;
  /** Why these: "Because you looked at …". Say here too when somebody has paid for a place. */
  description?: ReactNode;
  /** Without any, the section draws nothing at all. */
  products?: readonly ShopProduct[];
  /** Before the product's own part of its address. */
  path?: string;
  more?: { label: string; href: string } | null;
  /** The day from which on a product is called new: "2026-01-01". `null` calls none so. */
  newSince?: string | null;
  currency?: string;
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/** A handful of products with the reason why they stand there: seen last, new, goes well with. */
export function ProductShelf({
  look = "cards",
  title = text.title,
  description = text.description,
  products = ourProducts,
  path = ourPath,
  more = ourMore,
  newSince = ourNewSince,
  currency = ourCurrency,
  locale = ourLocale,
  labels: ownLabels,
  headingLevel = 2,
  ...props
}: ProductShelfProps) {
  if (products.length === 0) return null;
  const labels = { ...ourLabels, ...ownLabels };
  const words = { from: labels.from, now: labels.now, was: labels.was };
  // A product's name is one below the title.
  const level = Math.min(headingLevel + 1, 6) as 3;

  const header = (
    <div className="mb-8 flex flex-wrap items-end gap-x-8 gap-y-4 @2xl:mb-10">
      <SectionHeader className="mb-0 min-w-0 grow basis-72">
        <SectionTitle size="sm">{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>
      {more && (
        <a
          href={more.href}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "h-auto min-h-10 min-w-0 max-w-full shrink whitespace-normal wrap-anywhere py-1.5",
          )}
        >
          <span className="min-w-0">{more.label}</span>
        </a>
      )}
      {look === "cards" && (
        // The arrows come with the script, and only when there is more than fits. Their place is kept.
        <div className="hidden h-10 w-22 shrink-0 items-center gap-2 @2xl:flex">
          <ScrollRowPrevious />
          <ScrollRowNext />
        </div>
      )}
    </div>
  );

  const priceOf = (product: ShopProduct) => {
    const { value, was, from } = productPrice(product);
    return <Price value={value} was={was} from={from} size="sm" labels={words} />;
  };

  if (look === "board") {
    return (
      <Section headingLevel={headingLevel} {...props}>
        <MoneyProvider currency={currency} locale={locale}>
          {header}
          <GoodsShelf sizes={products.map(({ size }) => size)} arrange="spread">
            {products.map((product) => {
              const [picture] = product.pictures;
              const { isSoldOut } = productPrice(product);
              return (
                <GoodsShelfItem key={product.id}>
                  <GoodsShelfGood size={product.size} dimmed={isSoldOut}>
                    {picture && <ShopPicture picture={picture} fit="stand" alt="" loading="lazy" />}
                  </GoodsShelfGood>
                  <GoodsShelfTag>
                    <GoodsShelfName headingLevel={level} href={`${path}${product.slug}`}>
                      {product.name}
                    </GoodsShelfName>
                    {isSoldOut ? (
                      <p className="m-0 text-muted-foreground">{labels.soldOut}</p>
                    ) : (
                      priceOf(product)
                    )}
                  </GoodsShelfTag>
                </GoodsShelfItem>
              );
            })}
          </GoodsShelf>
        </MoneyProvider>
      </Section>
    );
  }

  return (
    <Section headingLevel={headingLevel} {...props}>
      <MoneyProvider currency={currency} locale={locale}>
        <ScrollRow
          // The section around it is the landmark.
          role="group"
          label={typeof title === "string" ? title : text.title}
          arrows="none"
          snap="start"
          respondTo="container"
          // A piece of the next one shows that the row goes on.
          itemWidth={{
            base: "max(43%,8.5rem)",
            sm: "max(30%,8.5rem)",
            lg: "calc((100% - 4rem)/5)",
          }}
          previousLabel={labels.previous}
          nextLabel={labels.next}
        >
          {header}
          <ScrollRowViewport>
            {products.map((product) => {
              const [picture] = productPhotos(product, product.variants[0]?.options ?? {});
              const { value, was, isSoldOut } = productPrice(product);
              const isNew = newSince !== null && product.addedAt >= newSince;
              return (
                <ScrollRowItem key={product.id}>
                  <ProductCard size="sm">
                    <ProductCardBody>
                      <ProductCardTitle headingLevel={level} href={`${path}${product.slug}`}>
                        {product.name}
                      </ProductCardTitle>
                      <ProductCardMeta>{product.maker}</ProductCardMeta>
                    </ProductCardBody>
                    <ProductCardFooter>{priceOf(product)}</ProductCardFooter>
                    <ProductCardMedia ratio={1} dimmed={isSoldOut}>
                      {picture && (
                        <ShopPicture
                          picture={picture}
                          alt=""
                          loading="lazy"
                          className="aspect-auto size-full"
                        />
                      )}
                      {(isSoldOut || was || isNew) && (
                        <ProductCardBadges>
                          {isSoldOut ? (
                            <Badge variant="secondary">{labels.soldOut}</Badge>
                          ) : was ? (
                            <Badge>
                              <PriceSaving now={value} was={was} label={labels.saving} />
                            </Badge>
                          ) : (
                            <Badge variant="secondary">{labels.isNew}</Badge>
                          )}
                        </ProductCardBadges>
                      )}
                    </ProductCardMedia>
                  </ProductCard>
                </ScrollRowItem>
              );
            })}
          </ScrollRowViewport>
        </ScrollRow>
      </MoneyProvider>
    </Section>
  );
}
