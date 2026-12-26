import {
  Voucher,
  VoucherAction,
  VoucherCode,
  VoucherTerms,
  VoucherTitle,
  VoucherValue,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type voucher from "../content/items/voucher.ts";

type Combination = CombinationOf<typeof voucher>;

export default function VoucherVariant({ kind, variant, orientation, size, status }: Combination) {
  const isCard = kind === "gift-card";
  const isWide = orientation === "horizontal";
  return (
    <Voucher
      className={isWide ? (isCard ? "w-lg max-w-full" : "w-96 max-w-full") : "w-64 max-w-full"}
      kind={kind}
      variant={variant}
      orientation={orientation}
      size={size}
      status={status}
      until="2099-05-31"
      timeZone="Europe/Dublin"
      currency="EUR"
      locale="en-IE"
    >
      {isCard ? (
        <VoucherValue amount="50.00" balance={status === "used" ? "0.00" : "32.50"} />
      ) : (
        <VoucherValue percent={15} />
      )}
      <VoucherTitle>{isCard ? "Gift card" : "Spring coats"}</VoucherTitle>
      <VoucherTerms>{isCard ? "For the whole shop" : "From €40, on coats only"}</VoucherTerms>
      {(isCard || status === "collected") && (
        <VoucherCode value={isCard ? "GIFT-9KQ2-4F2A" : "SPRING15"} />
      )}
      {!isCard && status === "available" && <VoucherAction onCollect={() => {}} />}
    </Voucher>
  );
}
