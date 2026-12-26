import { NutritionTable } from "glowyx-ui";

export default function NutritionTableBasic() {
  return (
    <NutritionTable
      values={{
        energyKj: 1549,
        energyKcal: 368,
        fat: "7.2",
        saturates: "1.1",
        carbohydrate: "58.7",
        sugars: "12.4",
        fibre: "8.9",
        protein: "10.8",
        salt: "0.02",
      }}
      portion={{ amount: 45 }}
      intake
      className="max-w-lg"
    >
      <p className="text-muted-foreground text-xs">
        The salt comes only from what is in the ingredients by nature.
      </p>
    </NutritionTable>
  );
}
