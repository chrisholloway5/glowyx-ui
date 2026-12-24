import { MoneyProvider, Price, PriceGroup, PriceUnit } from "glowyx-ui";

export default function PriceUnitPrice() {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <ul className="grid w-full max-w-md gap-4 sm:grid-cols-2">
        <li className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 text-card-foreground">
          <span className="font-medium text-sm">Ground coffee, 250 g</span>
          <PriceGroup layout="stacked">
            <Price value="6.90" />
            <PriceUnit value="2.76" per={100} unit="gram" />
          </PriceGroup>
        </li>
        <li className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 text-card-foreground">
          <span className="font-medium text-sm">Olive oil, 750 ml</span>
          <PriceGroup layout="stacked">
            <Price value="13.50" />
            <PriceUnit value="18.00" unit="liter" />
          </PriceGroup>
        </li>
      </ul>
    </MoneyProvider>
  );
}
