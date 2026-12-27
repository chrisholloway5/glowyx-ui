"use client";

import { Banner, BannerClose, BannerContent, Link } from "glowyx-ui";
import { orderLinks } from "@/content/order-words";
import { pages } from "@/content/pages";
import { checkoutWords } from "@/content/till-words";
import type { Late } from "./till";

/** Above the page: an order has arrived after all, or it hasn't. It is loaded when there is one. */
export default function LateNote({ order, onClose }: { order: Late; onClose: () => void }) {
  const isPlaced = "number" in order;
  return (
    <Banner tone={isPlaced ? "success" : "warning"} variant="soft" open onOpenChange={onClose}>
      <BannerContent>
        {isPlaced ? (
          <>
            {order.isEarlier
              ? checkoutWords.earlier(order.number)
              : checkoutWords.arrived(order.number)}{" "}
            <Link href={orderLinks.thanks.replace("{number}", encodeURIComponent(order.number))}>
              {checkoutWords.see}
            </Link>
          </>
        ) : (
          <>
            {order.error} <Link href={pages.checkout.href}>{checkoutWords.toTill}</Link>
          </>
        )}
      </BannerContent>
      <BannerClose label={checkoutWords.close} />
    </Banner>
  );
}
