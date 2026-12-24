import { Voucher, VoucherCode, VoucherTerms, VoucherTitle, VoucherValue } from "glowyx-ui";

export default function VoucherGiftCard() {
  return (
    <Voucher
      className="max-w-lg"
      kind="gift-card"
      variant="card"
      until="2029-12-31"
      timeZone="Europe/Dublin"
      currency="EUR"
      locale="en-IE"
    >
      <VoucherValue amount="50.00" balance="32.50" />
      <VoucherTitle>Gift card from Aoife</VoucherTitle>
      <VoucherTerms>For everything in the shop and online</VoucherTerms>
      <VoucherCode value="GIFT-9KQ2-71XM-4F2A" />
    </Voucher>
  );
}
