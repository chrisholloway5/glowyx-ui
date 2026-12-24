import {
  encodeQr,
  Voucher,
  VoucherCode,
  VoucherTerms,
  VoucherTitle,
  VoucherValue,
} from "glowyx-ui";

const code = "TRAIL-7QX2-K9M4";
const { size, path } = encodeQr(code);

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
        {/* A scanner needs dark squares on white, in a dark theme too, and four empty ones around. */}
        <svg
          role="img"
          aria-label="Code for the till"
          viewBox={`-4 -4 ${size + 8} ${size + 8}`}
          className="size-40 rounded-md bg-white text-black [print-color-adjust:exact] forced-color-adjust-none"
          shapeRendering="crispEdges"
        >
          <path fill="currentColor" d={path} />
        </svg>
      </VoucherCode>
    </Voucher>
  );
}
