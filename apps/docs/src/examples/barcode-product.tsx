import { Barcode, checkDigit } from "glowyx-ui";

const number = "400638133393";

export default function BarcodeProduct() {
  return (
    <figure className="grid justify-items-center gap-3">
      <Barcode value={number} format="ean-13" label="Product code" />
      <figcaption className="text-center text-muted-foreground text-sm">
        The number is {number}. Its check digit {checkDigit(number, "ean-13")} is added.
      </figcaption>
    </figure>
  );
}
