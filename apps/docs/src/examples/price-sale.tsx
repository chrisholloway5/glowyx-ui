import { MoneyProvider, Price, PriceGroup, PriceLowest, PriceNote, PriceSaving } from "glowyx-ui";

export default function PriceSale() {
  return (
    <MoneyProvider currency="EUR" locale="en-IE" tax="included">
      <PriceGroup layout="stacked">
        <Price value="39.00" was="52.00" size="lg" tone="sale" />
        <PriceSaving now="39.00" was="52.00" />
        <PriceLowest value="45.00" />
        <PriceNote labels={{ included: "Including VAT, plus delivery" }} />
      </PriceGroup>
    </MoneyProvider>
  );
}
