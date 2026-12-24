import { StockStatus, type StockStatusLabels } from "glowyx-ui";

const plural = new Intl.PluralRules("pl");
const pieces = { one: "sztuka", few: "sztuki", many: "sztuk", other: "sztuki", zero: "", two: "" };

const labels: Partial<StockStatusLabels> = {
  "in-stock": "W magazynie",
  low: (count) =>
    count === null ? "Ostatnie sztuki" : `Zostało: ${count} ${pieces[plural.select(count)]}`,
  "out-of-stock": "Brak w magazynie",
};

export default function StockStatusYourLanguage() {
  return (
    <div lang="pl" className="flex flex-wrap gap-x-6 gap-y-3">
      {[40, 5, 3, 1, 0].map((count) => (
        <StockStatus key={count} count={count} labels={labels} />
      ))}
    </div>
  );
}
