import { Barcode, Price } from "glowyx-ui";

export default function BarcodeLabel() {
  return (
    // White like the paper it is for, in dark mode too, so the code needs no plate of its own.
    <div className="light grid w-72 max-w-full gap-3 rounded-md border border-border bg-white py-4 text-black">
      <div className="flex items-start justify-between gap-3 px-4">
        <div className="min-w-0">
          <p className="font-semibold">Oak stool</p>
          <p className="text-sm">45 cm, oiled</p>
        </div>
        <Price value={89} currency="EUR" locale="en-IE" />
      </div>
      <Barcode
        value="4006381333931"
        format="ean-13"
        label="Product code"
        surface="none"
        height={48}
        className="mx-auto"
      />
    </div>
  );
}
