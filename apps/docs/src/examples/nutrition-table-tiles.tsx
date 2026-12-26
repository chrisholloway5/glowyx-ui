import { NutritionTable } from "glowyx-ui";

export default function NutritionTableTiles() {
  return (
    <NutritionTable
      variant="tiles"
      caption="Lentil soup with yoghurt"
      values={{
        energyKj: 331,
        energyKcal: 79,
        fat: "2.9",
        saturates: "1.2",
        carbohydrate: "8.4",
        sugars: "2.1",
        protein: "4.1",
        salt: "0.61",
      }}
      portion={{ label: "Per bowl", amount: 400 }}
      intake
      className="max-w-xl"
    />
  );
}
