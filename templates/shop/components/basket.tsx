"use client";

import { CartPage, type CartPageProps } from "@/components/cart-page/cart-page";
import { basketWords } from "@/content/till-words";
import { askCode } from "@/lib/server";
import { CountryChoice } from "./country-choice";
import { useTill } from "./till";
import { TryOut } from "./try-out";

/** The page of the basket: what is in it, what is put aside, codes, and the whole sum for the country. */
export function Basket() {
  const till = useTill();
  const { basket, items, later, known, failed, ask, country, sums, codes, wanted } = till;
  const [way] = country.ways;
  // Whoever has a code for the parcel needn't buy more to have it for nothing.
  const isFree = codes.some(({ saving }) => saving !== undefined && Number(saving) === 0);

  const onApplyCode = async (typed: string) => {
    const code = typed.trim().toUpperCase();
    const answer = await askCode(code, wanted, country.code);
    if ("error" in answer) return { error: answer.error };
    // One for the goods and one for the parcel can go together.
    const isForParcel = "freeDelivery" in answer.saving;
    const others = codes.filter(({ saving }) => saving !== undefined);
    if (others.some((one) => (Number(one.saving) === 0) === isForParcel)) {
      return { error: basketWords.oneCode };
    }
    basket.setCodes((last) => [...last.filter((one) => one !== code), code]);
    return undefined;
  };

  const cart: CartPageProps["cart"] = {
    items: known ? items : undefined,
    saved: later,
    codes: codes.map(({ code, label, saving, error }) => ({
      code,
      ...(label && { label }),
      saving: saving ?? null,
      ...(error && { error }),
    })),
    amounts: { ...sums, delivery: sums.delivery ?? null, wrap: null },
    status: failed && items.length > 0 ? "error" : "ready",
    onRetry: ask,
    onQuantityChange: basket.setQuantity,
    onRemove: basket.remove,
    onRestore: ({ id, quantity }) => basket.putBack(id, quantity),
    onSave: (id) => basket.move(id, "later"),
    onMoveToCart: (id) => basket.move(id, "lines"),
    onSavedRemove: basket.dropLater,
    onSavedRestore: ({ id }) => basket.putBack(id, 1, "later"),
    onApplyCode,
    onRemoveCode: (code) => basket.setCodes((last) => last.filter((one) => one !== code)),
  };

  return (
    <>
      <CartPage
        headingLevel={1}
        cart={cart}
        delivery={
          way
            ? {
                label: basketWords.parcelTo(country.called ?? country.name),
                price: way.price,
                freeFrom: isFree ? undefined : way.freeFrom,
              }
            : null
        }
        currency={country.currency}
      />
      {/* Once it is known how long the list above is, so that nothing here moves down. */}
      {known && (
        <div className="px-4 pb-16 lg:px-8">
          <div className="mx-auto grid max-w-6xl justify-items-start gap-6">
            <CountryChoice />
            <TryOut />
          </div>
        </div>
      )}
    </>
  );
}
