"use client";

import { SiteFooterShop } from "@/components/site-footer-shop/site-footer-shop";
import { footerWords } from "@/content/footer";
import { pages } from "@/content/pages";
import { useTill } from "./till";

/** The end of each page: what people ask before they buy, with the prices of their own country. */
export function SiteFooter() {
  const { country } = useTill();
  return (
    <SiteFooterShop
      home={pages.home.href}
      currency={country.currency}
      delivery={{
        ways: country.ways.map(({ title, price, freeFrom, days }) => ({
          label: title,
          time: footerWords.days(...days),
          price,
          freeFrom,
        })),
        note: footerWords.leaves(country.called ?? country.name),
        link: { label: footerWords.elsewhere, href: pages.delivery.href },
      }}
      className="site-footer"
    />
  );
}
