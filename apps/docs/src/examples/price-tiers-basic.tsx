import { PriceTiers } from "glowyx-ui";

export default function PriceTiersBasic() {
  return (
    <PriceTiers
      className="max-w-md"
      currency="EUR"
      tiers={[
        { upTo: 9, unitAmount: 12 },
        { upTo: 49, unitAmount: 10.5 },
        { upTo: null, unitAmount: 9 },
      ]}
    />
  );
}
