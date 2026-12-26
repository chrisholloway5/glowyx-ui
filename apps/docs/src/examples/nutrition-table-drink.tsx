import { NutritionTable } from "glowyx-ui";

export default function NutritionTableDrink() {
  return (
    <NutritionTable
      caption="Blackcurrant drink"
      per="ml"
      values={{
        fat: "<0.5",
        carbohydrate: "4.6",
        sugars: "4.5",
        protein: "<0.5",
        salt: "0.01",
      }}
      extras={[{ label: "Vitamin C", value: 12, unit: "mg", share: 15 }]}
      portion={{ label: "Per bottle", amount: 330 }}
      estimate
      size="sm"
      className="max-w-md"
    />
  );
}
