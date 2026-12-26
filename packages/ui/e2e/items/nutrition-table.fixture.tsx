import { IngredientList, NutritionTable } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const values = {
  energyKj: 12549,
  energyKcal: 3368,
  fat: "7.2",
  saturates: "1.1",
  carbohydrate: "58.7",
  sugars: "12.4",
  fibre: "8.9",
  protein: "10.8",
  salt: "0.02",
};

/** One word of forty wide letters. */
const wide = "W".repeat(40);

createRoot(document.getElementById("root") as HTMLElement).render(
  <div style={{ display: "grid", gap: 32, justifyItems: "start" }}>
    <section id="wide" style={{ width: "min(100%, 34rem)" }}>
      <NutritionTable locale="en-IE" values={values} portion={{ amount: 45 }} intake />
    </section>
    <section id="narrow" style={{ width: 220 }}>
      <NutritionTable
        locale="en-IE"
        values={values}
        prepared={{ values }}
        portion={{ amount: 45 }}
        extras={[{ label: "Vitamin C", value: 12, unit: "mg", share: 15 }]}
        intake
      />
    </section>
    <section id="tiles" style={{ width: 220 }}>
      <NutritionTable locale="en-IE" values={values} variant="tiles" intake />
      <NutritionTable
        locale="en-IE"
        values={values}
        variant="tiles"
        size="sm"
        rows={["carbohydrate", "polyunsaturates", "protein"]}
      />
      <IngredientList
        items={[
          { name: wide, allergen: true },
          { name: "شوفان", percent: 12 },
        ]}
        contains={[wide]}
        mayContain={[wide]}
      />
    </section>
    <section id="row" style={{ display: "flex", gap: 16, width: "min(100%, 60rem)" }}>
      <p>What is in one of our bowls of soup.</p>
      <NutritionTable locale="en-IE" values={values} variant="tiles" />
    </section>
  </div>,
);
