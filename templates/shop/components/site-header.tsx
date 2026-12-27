"use client";

import { usePathname } from "next/navigation";
import type { FormEvent } from "react";
import { SiteHeaderShop } from "@/components/site-header-shop/site-header-shop";
import type { Suggest } from "@/components/site-header-shop/site-header-shop-data";
import { addressOf, goodsPath, pages } from "@/content/pages";
import { findWords, money } from "@/content/words";
import { findIn } from "@/lib/find";
import { pricesOf } from "@/lib/prices";
import { askEntries } from "@/lib/use-entries";
import { useLook } from "@/lib/use-look";
import { BasketButton } from "./basket-button";
import { CountryButton } from "./country-choice";
import { useTill } from "./till";

/** So many show below the field. The last line leads to all of them. */
const most = 6;

/** The sign above the door: the walls, the search, the country, my orders and the basket. */
export function SiteHeader() {
  const path = addressOf(usePathname());
  const { country } = useTill();
  const { look } = useLook();

  const suggest: Suggest = async ({ query }) => {
    const items = findIn(await askEntries(), query)
      .slice(0, most)
      .map((entry) => ({
        label: entry.name,
        href: `${goodsPath}${entry.slug}`,
        note: money(pricesOf(entry, country.currency).price, country.currency),
        // biome-ignore lint/performance/noImgElement: a drawing of a few kilobytes
        picture: <img src={entry.picture} alt="" className="size-full object-cover" />,
      }));
    return items.length > 0 ? [{ label: findWords.things, items }] : [];
  };

  const onSubmit = (event: FormEvent<HTMLElement>) => {
    event.preventDefault();
    look(String(new FormData(event.target as HTMLFormElement).get("q") ?? ""));
  };

  return (
    <SiteHeaderShop
      home={pages.home.href}
      path={path}
      searchAction={pages.shelves.href}
      suggest={suggest}
      onSubmit={onSubmit}
      cart={
        <>
          <CountryButton />
          <BasketButton />
        </>
      }
      // The front page has the search in large.
      data-front={path === pages.home.href ? "" : undefined}
      className="site-header"
    />
  );
}
