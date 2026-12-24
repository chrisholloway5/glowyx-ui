"use client";

import {
  Voucher,
  VoucherAction,
  VoucherCode,
  VoucherTerms,
  VoucherTitle,
  VoucherValue,
} from "glowyx-ui";

/** Stands in for your server, which knows whose coupon this is. */
const collect = () =>
  new Promise<{ code: string }>((resolve) => setTimeout(resolve, 600, { code: "SPRING15" }));

export default function VoucherBasic() {
  return (
    <Voucher className="max-w-md" until="2027-05-31" timeZone="Europe/Dublin" locale="en-IE">
      <VoucherValue percent={15} />
      <VoucherTitle>Spring coats</VoucherTitle>
      <VoucherTerms more="Once for each customer, and not together with another offer. Coats that are marked down already are left out.">
        From €40, on coats only
      </VoucherTerms>
      <VoucherCode />
      <VoucherAction onCollect={collect} />
    </Voucher>
  );
}
