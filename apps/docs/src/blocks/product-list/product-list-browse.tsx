"use client";

import { cn } from "cn";
import {
  type AddressSearch,
  Badge,
  Button,
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  formatMoney,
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
  ProductFilterApplied,
  ProductFilterApply,
  ProductFilterClear,
  ProductFilterGroup,
  ProductFilterOption,
  type ProductFilterRange,
  ProductFilters,
  type ProductFiltersValue,
  ProductGrid,
  ProductGridEmpty,
  ProductGridItem,
  ProductGridMore,
  productPhotos,
  productPrice,
  RangeFilter,
  RangeFilterFields,
  RangeFilterSlider,
  type SectionProps,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  type ShopDepartment,
  ShopPicture,
  type ShopProduct,
  SliderBubble,
  useAddressState,
  useListPlace,
  writeAddress,
} from "glowyx-ui";
import { SlidersHorizontalIcon } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import {
  currency as ourCurrency,
  departments as ourDepartments,
  labels as ourLabels,
  locale as ourLocale,
  newSince as ourNewSince,
  options as ourOptions,
  path as ourPath,
  products as ourProducts,
  stars as ourStars,
  step as ourStep,
} from "./product-list-data";
import {
  countOn,
  countWith,
  type Found,
  fieldsFor,
  find,
  groupsFrom,
  isOn,
  orders,
  stopsUpTo,
  strictest,
} from "./product-list-filter";
import { useBackShuts, useListStart } from "./product-list-view";

/** With large text a button's words take a second line, and aren't cut. */
const wraps = "h-auto min-h-10 min-w-0 shrink whitespace-normal wrap-anywhere py-1.5";

export interface ProductListBrowseProps {
  /** Cards in columns, or things that stand on boards in their own sizes. */
  look?: "cards" | "boards" | undefined;
  /** Beside the products where there is room, or behind a button at every width. */
  filters?: "side" | "drawer" | undefined;
  products?: readonly ShopProduct[] | undefined;
  departments?: readonly Pick<ShopDepartment, "id" | "name">[] | undefined;
  /** The options of the products that people can filter by: `["Size", "Colour"]`. */
  options?: readonly string[] | undefined;
  /** How many stars at least one can ask for. An empty list leaves the group out. */
  stars?: readonly number[] | undefined;
  /** Before the product's own part of its address. */
  path?: string | undefined;
  /** How many show at first and come with each press. */
  step?: number | undefined;
  /** The query of the page's address, as your server has it: then the first HTML is filtered already. */
  search?: AddressSearch | undefined;
  /** The day from which on a product is called new. `null` calls none so. */
  newSince?: string | null | undefined;
  currency?: string | undefined;
  locale?: string | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  headingLevel?: SectionProps["headingLevel"];
}

/** What one works with: filters and order, both in the address, and the products. */
export function ProductListBrowse({
  look = "cards",
  filters: place = "side",
  products = ourProducts,
  departments = ourDepartments,
  options = ourOptions,
  stars = ourStars,
  path = ourPath,
  step = ourStep,
  search,
  newSince = ourNewSince,
  currency = ourCurrency,
  locale = ourLocale,
  labels: ownLabels,
  headingLevel = 2,
}: ProductListBrowseProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const level = Math.min(headingLevel + 1, 6) as 3;
  // By what is in it: a list that is written in a page's code is a new one at each drawing.
  const optionNames = options.join("\n");
  const groups = useMemo(
    () => groupsFrom(products, optionNames.split("\n")),
    [products, optionNames],
  );
  const { fields, resets } = useMemo(() => {
    const fields = fieldsFor(groups);
    // The names of the options aren't known to the types.
    const names = Object.keys(fields) as (keyof typeof fields)[];
    return { fields, resets: { page: names.filter((name) => name !== "page") } };
  }, [groups]);
  const [state, setState] = useAddressState(fields, { history: "push", resets, initial: search });
  const { sort, page, ...filters } = state;
  // What is chosen in the panel is a draft of what applies. When that changes, it has had its day.
  const base = JSON.stringify(filters);
  const [drafted, setDraft] = useState<{ base: string; value: ProductFiltersValue }>({
    base,
    value: filters,
  });
  const draft = drafted.base === base ? drafted.value : filters;
  const [isOpen, setOpen] = useState(false);
  const keepEntry = useBackShuts(isOpen, setOpen);
  const { start, ask, hold } = useListStart();

  const found = find(products, filters, groups, sort);
  const shown = found.slice(0, page * step);
  const change = (next: ProductFiltersValue, history: "push" | "replace" = "push") => {
    ask();
    setState(
      { ...next, price: (next.price as ProductFilterRange | undefined) ?? [null, null] },
      { history },
    );
  };
  const { restore, remember } = useListPlace({
    // Only a key of the browser's memory: it doesn't show, so it may differ from the server's.
    key: `${globalThis.location?.pathname ?? ""}${writeAddress(fields, { ...state, page: 1 })}`,
    count: shown.length,
  });

  const money = (amount: number) => formatMoney(amount, { currency, locale, trimZeros: true });
  const stops = useMemo(
    () =>
      stopsUpTo(
        Math.max(0, ...products.flatMap(({ variants }) => variants.map((one) => +one.price))),
      ),
    [products],
  );
  const inUse = countOn(filters);
  const kinds = departments.filter(({ id }) => products.some(({ category }) => category === id));
  const nameOf = (group: string) =>
    ({ department: labels.department, price: labels.price, rating: labels.rating })[group] ??
    (group === "stock"
      ? labels.stock
      : (groups.find(({ name }) => name === group)?.option ?? group));

  // As elements and not as a component, so that the chips know the words of a panel that is closed.
  const groupsFor = (value: ProductFiltersValue): ReactNode => {
    const count = (name: string, option: string) =>
      countWith(products, value, groups, name, option);
    return (
      <>
        {kinds.length > 1 && (
          <ProductFilterGroup name="department" label={labels.department}>
            {kinds.map(({ id, name }) => (
              <ProductFilterOption key={id} value={id} count={count("department", id)}>
                {name}
              </ProductFilterOption>
            ))}
          </ProductFilterGroup>
        )}
        {groups.map(({ name, option, values }) => {
          const isColour = values.every(({ color }) => color !== undefined);
          return (
            <ProductFilterGroup
              key={name}
              name={name}
              label={option}
              look={isColour ? "swatches" : "chips"}
              maxVisible={12}
              searchable={isColour ? false : undefined}
            >
              {values.map(({ value, label, color }) => (
                <ProductFilterOption
                  key={value}
                  value={value}
                  color={color}
                  count={count(name, value)}
                >
                  {label ?? value}
                </ProductFilterOption>
              ))}
            </ProductFilterGroup>
          );
        })}
        <ProductFilterGroup
          name="price"
          label={labels.price}
          type="range"
          format={([from, to]: ProductFilterRange) =>
            from === null
              ? labels.priceUpTo(money(to ?? 0))
              : to === null
                ? labels.priceFrom(money(from))
                : labels.priceBetween(money(from), money(to))
          }
        >
          {(price) => (
            <RangeFilter
              {...price}
              min={0}
              max={stops.at(-1) ?? 1}
              scale={stops}
              format={{ style: "currency", currency, maximumFractionDigits: 0 }}
              locale={locale}
              size="sm"
              labels={labels.range}
            >
              <RangeFilterSlider>
                <SliderBubble
                  format={(one) =>
                    one === stops.at(-1) ? labels.range.open(money(one), "to") : money(one)
                  }
                  rangeLabel={labels.priceBetween}
                />
              </RangeFilterSlider>
              {/* With large text two of them beside each other would have no room for a number. */}
              <div className="@container">
                <RangeFilterFields className="@max-[11rem]:grid-cols-1 @max-[11rem]:[&_[data-slot=range-filter-dash]]:hidden" />
              </div>
            </RangeFilter>
          )}
        </ProductFilterGroup>
        {stars.length > 0 && (
          <ProductFilterGroup name="rating" label={labels.rating} type="single">
            <ProductFilterOption value="" count={count("rating", "")}>
              {labels.anyRating}
            </ProductFilterOption>
            {stars.map((least) => (
              <ProductFilterOption
                key={least}
                value={String(least)}
                count={count("rating", String(least))}
              >
                {labels.stars(least)}
              </ProductFilterOption>
            ))}
          </ProductFilterGroup>
        )}
        <ProductFilterGroup name="stock" label={labels.stock}>
          <ProductFilterOption value="yes" count={count("stock", "yes")}>
            {labels.inStock}
          </ProductFilterOption>
        </ProductFilterGroup>
      </>
    );
  };

  /** What a card and a tag both say. */
  const detailsOf = ({ product, variants }: Found) => {
    const { value, was, from, isSoldOut } = productPrice({ variants });
    // The picture and the link show the colour that somebody asked for.
    const chosen = Object.fromEntries(
      groups.flatMap(({ name, option }) => {
        const one = variants[0]?.options[option];
        return one !== undefined && isOn((filters as ProductFiltersValue)[name])
          ? [[option, one]]
          : [];
      }),
    );
    const [picture] = productPhotos(
      product,
      Object.keys(chosen).length > 0 ? chosen : (product.variants[0]?.options ?? {}),
    );
    const query = new URLSearchParams(
      Object.entries(chosen).map(([option, one]) => [
        groups.find((group) => group.option === option)?.name ?? option,
        one,
      ]),
    ).toString();
    return {
      isSoldOut,
      was,
      value,
      picture,
      href: `${path}${product.slug}${query && `?${query}`}`,
      price: (
        <Price
          value={value}
          was={was}
          from={from}
          size="sm"
          labels={{ from: labels.from, now: labels.now, was: labels.was }}
        />
      ),
    };
  };

  const list =
    look === "boards" && shown.length > 0 ? (
      <GoodsShelf
        aria-label={labels.goods}
        sizes={found.map(({ product }) => product.size)}
        className="pb-2"
      >
        {shown.map((one) => {
          const { picture, price, href, isSoldOut } = detailsOf(one);
          const { id, name, size } = one.product;
          return (
            <GoodsShelfItem key={id}>
              <GoodsShelfGood size={size} dimmed={isSoldOut}>
                {picture && <ShopPicture picture={picture} fit="stand" alt="" loading="lazy" />}
              </GoodsShelfGood>
              <GoodsShelfTag>
                <GoodsShelfName headingLevel={level} href={href} {...remember(id)}>
                  {name}
                </GoodsShelfName>
                {isSoldOut ? <p className="m-0 text-muted-foreground">{labels.soldOut}</p> : price}
              </GoodsShelfTag>
            </GoodsShelfItem>
          );
        })}
      </GoodsShelf>
    ) : (
      shown.map((one, at) => {
        const { picture, price, href, isSoldOut, was, value } = detailsOf(one);
        const { id, name, maker, addedAt, options } = one.product;
        const colours = options.find(({ values }) => values[0]?.color)?.values.length ?? 1;
        const isNew = newSince !== null && addedAt >= newSince;
        return (
          <ProductGridItem key={id}>
            <ProductCard size="sm">
              <ProductCardBody>
                <ProductCardTitle headingLevel={level} href={href} {...remember(id)}>
                  {name}
                </ProductCardTitle>
                <ProductCardMeta className="flex flex-wrap gap-x-2">
                  <span className="min-w-0">{maker}</span>
                  {colours > 1 && <span className="min-w-0">{labels.colours(colours)}</span>}
                </ProductCardMeta>
              </ProductCardBody>
              <ProductCardFooter>{price}</ProductCardFooter>
              <ProductCardMedia ratio={1} dimmed={isSoldOut}>
                {picture && (
                  <ShopPicture
                    picture={picture}
                    alt=""
                    loading={at < 4 ? "eager" : "lazy"}
                    className="aspect-auto size-full"
                  />
                )}
                {(isSoldOut || was || isNew) && (
                  <ProductCardBadges>
                    {isSoldOut ? (
                      <Badge variant="secondary">{labels.soldOut}</Badge>
                    ) : was ? (
                      <PriceSaving now={value} was={was} label={labels.saving} />
                    ) : (
                      <Badge variant="secondary">{labels.isNew}</Badge>
                    )}
                  </ProductCardBadges>
                )}
              </ProductCardMedia>
            </ProductCard>
          </ProductGridItem>
        );
      })
    );

  const worst = found.length === 0 ? strictest(products, filters, groups) : undefined;
  const more = (
    <ProductGridMore
      loaded={shown.length}
      total={found.length}
      hasMore={shown.length < found.length}
      resetKey={base + sort}
      // A link until the script runs, so that people without it and search engines get on.
      href={writeAddress(fields, { ...state, page: page + 1 }, search) || "?"}
      // Back leads to the page before, and not through every press here.
      onLoadMore={async () => setState({ page: page + 1 }, { history: "replace" })}
      labels={labels.more}
      className="mt-10"
    />
  );

  return (
    <MoneyProvider currency={currency} locale={locale}>
      <ProductFilters
        value={filters}
        onValueChange={(next) => change(next)}
        results={found.length}
        locale={locale}
        labels={labels.filters}
        className={cn(
          place === "side" && "@4xl:grid @4xl:grid-cols-[15rem_minmax(0,1fr)] @4xl:gap-x-10",
        )}
      >
        {place === "side" && (
          // It scrolls by itself when it is higher than the window. The rings of the focus need the room.
          // biome-ignore lint/a11y/useSemanticElements: a fieldset takes its height from what is in it.
          <div
            role="group"
            aria-label={labels.filter}
            className="sticky top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+1rem)] hidden max-h-[calc(100dvh-var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-2rem)] self-start overflow-y-auto overscroll-contain px-1.5 pb-1.5 @4xl:-ms-1.5 @4xl:block noscript:hidden!"
          >
            {groupsFor(filters)}
          </div>
        )}
        <div
          ref={start}
          className="min-w-0 scroll-mt-[max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))]"
        >
          <div
            className={cn(
              "mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 noscript:static",
              // Under the page's header, where a list gets long.
              "sticky top-(--glowyx-sticky-top,var(--glowyx-inset-top,0px)) z-10 bg-(--glowyx-section-ground,var(--background)) py-2",
              place === "side" && "@4xl:static",
            )}
          >
            <Drawer
              open={isOpen}
              onOpenChange={(next) => {
                if (next) {
                  setDraft({ base, value: filters });
                  hold(true);
                }
                setOpen(next);
              }}
              onOpenChangeComplete={(isThere) => !isThere && hold(false)}
            >
              <DrawerTrigger
                render={
                  <Button
                    variant="outline"
                    className={cn("min-w-0 noscript:hidden", place === "side" && "@4xl:hidden")}
                  />
                }
              >
                <SlidersHorizontalIcon aria-hidden="true" />
                {inUse > 0 ? labels.filterCount(inUse) : labels.filter}
              </DrawerTrigger>
              <DrawerContent size="sm" scroll="body" closeLabel={labels.close}>
                <ProductFilters
                  mode="apply"
                  value={filters}
                  onValueChange={(next) => {
                    keepEntry();
                    change(next, "replace");
                  }}
                  onDraftChange={(value) => setDraft({ base, value })}
                  results={find(products, draft, groups, "suggested").length}
                  locale={locale}
                  labels={labels.filters}
                  className="flex min-h-0 flex-1 flex-col"
                >
                  <DrawerHeader>
                    <DrawerTitle>{labels.filter}</DrawerTitle>
                    <DrawerDescription>{labels.filterNote}</DrawerDescription>
                  </DrawerHeader>
                  {/* Under large text on a phone the head and the foot take nearly all: then the whole window scrolls. */}
                  <DrawerBody className="min-h-32">{groupsFor(draft)}</DrawerBody>
                  <DrawerFooter>
                    <ProductFilterClear variant="outline" size="md" className={wraps} />
                    <DrawerClose render={<ProductFilterApply className={wraps} />} />
                  </DrawerFooter>
                </ProductFilters>
              </DrawerContent>
            </Drawer>
            {/* Product Filters says the new number to screen readers. */}
            <p className="m-0 min-w-0 grow text-muted-foreground text-sm">
              {labels.count(found.length)}
            </p>
            <Select
              items={orders.map((value) => ({ value, label: labels.sorts[value] }))}
              value={sort}
              onValueChange={(next) => {
                if (!next) return;
                ask();
                setState({ sort: next });
              }}
            >
              <SelectTrigger
                aria-label={labels.sort}
                className="h-auto min-h-10 w-auto min-w-0 max-w-full noscript:hidden"
              >
                <SelectValue className="min-w-0 whitespace-normal text-start wrap-anywhere" />
              </SelectTrigger>
              <SelectContent align="end">
                {orders.map((value) => (
                  <SelectItem key={value} value={value}>
                    {labels.sorts[value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {inUse > 0 && (
            <ProductFilterApplied className="mb-6">
              <ProductFilterClear />
            </ProductFilterApplied>
          )}
          <div ref={restore}>
            {look === "boards" && shown.length > 0 ? (
              <>
                {list}
                {more}
              </>
            ) : (
              <ProductGrid
                aria-label={labels.goods}
                density="compact"
                maxColumns={place === "side" ? 4 : 5}
                empty={
                  <ProductGridEmpty
                    headingLevel={level}
                    title={labels.none}
                    description={worst ? labels.noneDescription : labels.noneAtAll}
                  >
                    {worst && (
                      <ProductFilterClear name={worst.name} variant="default" size="md">
                        {labels.without(nameOf(worst.name), worst.count)}
                      </ProductFilterClear>
                    )}
                  </ProductGridEmpty>
                }
                more={more}
              >
                {list}
              </ProductGrid>
            )}
          </div>
        </div>
      </ProductFilters>
    </MoneyProvider>
  );
}
