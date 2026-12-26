import { NutritionTable } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type nutritionTable from "../content/items/nutrition-table.ts";

const muesli = {
  energyKj: 1549,
  energyKcal: 368,
  fat: "7.2",
  saturates: "1.1",
  carbohydrate: "58.7",
  sugars: "12.4",
  fibre: "8.9",
  protein: "10.8",
  salt: "0.02",
};

export default function NutritionTableVariant({
  variant,
  size,
  columns,
}: CombinationOf<typeof nutritionTable>) {
  return (
    <NutritionTable
      variant={variant}
      size={size}
      values={muesli}
      portion={columns === "by 100" ? undefined : { amount: 45 }}
      intake={columns === "with the daily share"}
      className="w-96 max-w-full"
    />
  );
}
