"use client";

import { Banner, BannerClose, BannerContent, Link } from "glowyx-ui";
import { orderLinks } from "@/content/order-words";
import { checkoutWords } from "@/content/till-words";
import type { Arrived } from "./till";

/** Above the page: an order has arrived after all. It is loaded when there is one. */
export default function LateNote({ order, onClose }: { order: Arrived; onClose: () => void }) {
  const { number, isEarlier } = order;
  return (
    <Banner tone="success" variant="soft" open onOpenChange={onClose}>
      <BannerContent>
        {isEarlier ? checkoutWords.earlier(number) : checkoutWords.arrived(number)}{" "}
        <Link href={orderLinks.thanks.replace("{number}", encodeURIComponent(number))}>
          {checkoutWords.see}
        </Link>
      </BannerContent>
      <BannerClose label={checkoutWords.close} />
    </Banner>
  );
}
