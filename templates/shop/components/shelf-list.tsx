"use client";

import { cn } from "cn";
import { addressField, Button, Link, useAddressState } from "glowyx-ui";
import { useEffect, useMemo } from "react";
import { PaintedName } from "@/components/painted-name";
import { ProductList, type ProductListProps } from "@/components/product-list/product-list";
import { listWords } from "@/content/lists";
import { pages } from "@/content/pages";
import { findIn } from "@/lib/find";
import { inMoney, type ShelfProduct } from "@/lib/prices";
import { useCountry } from "@/lib/use-country";
import { useEntries } from "@/lib/use-entries";
import { useList } from "@/lib/use-list";

export interface ShelfListProps extends Omit<ProductListProps, "products" | "title"> {
  title: string;
  /** What is sent with the page: all of the wall, or its beginning. */
  products: readonly ShelfProduct[];
  /** How many there are. */
  total: number;
  /** The name of the file with all of them, in /lists. */
  file: string;
}

const fields = { q: addressField.text("") };

/** A wall with its filters, in the money of the country. With `?q=` in the address it is what the search found. */
export function ShelfList({
  title,
  description,
  products: sent,
  total,
  file,
  className,
  ...props
}: ShelfListProps) {
  const { country } = useCountry();
  const { products: all, failed, again } = useList(sent, total, file);
  const [{ q }, setAddress] = useAddressState(fields, { history: "push" });
  const query = q.trim();
  const { entries, status, load } = useEntries();
  useEffect(() => {
    if (query) load();
  }, [query, load]);

  const { currency } = country;
  const products = useMemo(() => {
    const fitting = query && entries ? findIn(entries, query) : undefined;
    const bySlug = new Map(all.map((product) => [product.slug, product]));
    const chosen = fitting?.flatMap(({ slug }) => bySlug.get(slug) ?? []) ?? all;
    return chosen.map((product) => inMoney(product, currency));
  }, [all, entries, query, currency]);

  const isLooking = query !== "" && !entries && status !== "failed";
  return (
    <ProductList
      look="boards"
      {...props}
      className={cn(
        // What was found may be a single thing: the foot of the page doesn't come up for it.
        query && "min-h-svh",
        // Nothing of the wall counts as found meanwhile. It keeps its place, so that little moves.
        isLooking && "[&_[data-slot=product-filters]]:invisible",
        className,
      )}
      currency={currency}
      products={products}
      title={
        query ? (
          <span className="wrap-anywhere">{listWords.found(query)}</span>
        ) : (
          <PaintedName className="text-[clamp(3rem,11cqw,8rem)]">{title}</PaintedName>
        )
      }
      description={
        <>
          <span role="status">
            {!query
              ? description
              : isLooking
                ? listWords.looking
                : entries
                  ? listWords.foundText(products.length)
                  : listWords.notFound}
          </span>
          {query && (
            <Link
              href={pages.shelves.href}
              onClick={(event) => {
                event.preventDefault();
                setAddress({ q: "" });
              }}
              className="ms-2"
            >
              {listWords.drop}
            </Link>
          )}
          {query && status === "failed" && (
            <Button size="sm" variant="outline" onClick={load} className="mt-3 flex">
              {listWords.again}
            </Button>
          )}
          {failed && (
            <span role="alert" className="mt-3 flex flex-wrap items-center gap-3">
              {listWords.failed}
              <Button size="sm" variant="outline" onClick={again}>
                {listWords.again}
              </Button>
            </span>
          )}
        </>
      }
    />
  );
}
