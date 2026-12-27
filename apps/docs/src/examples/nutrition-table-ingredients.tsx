import { IngredientList } from "glowyx-ui";

export default function NutritionTableIngredients() {
  return (
    <IngredientList
      items={[
        { name: "Oat flakes", percent: 48, allergen: true },
        { name: "raisins", percent: 14 },
        {
          name: "dark chocolate",
          percent: 12,
          items: [
            { name: "cocoa mass" },
            { name: "sugar" },
            { name: "cocoa butter" },
            { name: "emulsifier", items: [{ name: "soya lecithin", allergen: true }] },
          ],
        },
        { name: "hazelnuts", percent: 9, allergen: true },
        { name: "sunflower seeds" },
        { name: "honey" },
        { name: "sea salt" },
      ]}
      contains={["oats", "soya", "hazelnuts"]}
      mayContain={["other nuts", "milk"]}
    />
  );
}
