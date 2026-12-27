"use client";

import { useEffect, useMemo } from "react";
import { NotFoundPage } from "@/components/not-found-page/not-found-page";
import { pages } from "@/components/not-found-page/not-found-page-data";
import { goodsPath } from "@/content/pages";
import { useEntries } from "@/lib/use-entries";
import { ShopFrame } from "./shop-frame";
import { Wall } from "./wall";

/** The page for a wrong address. The names of the articles are fetched here, to say which of them was meant. */
export default function Lost() {
  const { entries, load } = useEntries();
  useEffect(load, [load]);
  const all = useMemo(
    () => [
      ...pages,
      ...(entries ?? []).map(({ slug, name }) => ({ title: name, href: `${goodsPath}${slug}` })),
    ],
    [entries],
  );
  return (
    <ShopFrame>
      <Wall className="@container min-h-svh">
        <NotFoundPage pages={all} />
      </Wall>
    </ShopFrame>
  );
}
