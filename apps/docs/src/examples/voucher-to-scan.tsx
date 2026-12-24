import { QrCode, Voucher, VoucherCode, VoucherTerms, VoucherTitle, VoucherValue } from "glowyx-ui";

const code = "TRAIL-7QX2-K9M4";

export default function VoucherToScan() {
  return (
    <Voucher
      className="max-w-xs"
      orientation="vertical"
      status="collected"
      until="2027-06-30"
      timeZone="Europe/Dublin"
      currency="EUR"
      locale="en-IE"
    >
      <VoucherValue amount="10.00" />
      <VoucherTitle>Walking boots</VoucherTitle>
      <VoucherTerms>From €80. Show this code at the till.</VoucherTerms>
      <VoucherCode value={code}>
        <QrCode value={code} label="Code for the till" />
      </VoucherCode>
    </Voucher>
  );
}
