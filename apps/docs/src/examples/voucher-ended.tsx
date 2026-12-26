import { Voucher, VoucherCode, VoucherTerms, VoucherTitle, VoucherValue } from "glowyx-ui";

export default function VoucherEnded() {
  return (
    <div className="grid w-full max-w-md gap-4">
      <Voucher status="used" currency="EUR" locale="en-IE">
        <VoucherValue amount="5.00" />
        <VoucherTitle>Welcome to the shop</VoucherTitle>
        <VoucherTerms>From €30, on your first order</VoucherTerms>
        <VoucherCode value="HELLO5" />
      </Voucher>
      <Voucher
        until="2026-08-31"
        now="2026-09-04T09:00:00Z"
        timeZone="Europe/Dublin"
        locale="en-IE"
      >
        <VoucherValue percent={20} />
        <VoucherTitle>Tents and sleeping bags</VoucherTitle>
        <VoucherTerms>On everything in the camping department</VoucherTerms>
      </Voucher>
    </div>
  );
}
