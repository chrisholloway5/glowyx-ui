// Fields that hold chips, put together from chipClasses, each beside an Input.
import { chipClasses, Input } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const { chip, tone, size: sizes, label, remove, row } = chipClasses;
const word = "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch";

function Field({ size, values }: { size: "sm" | "md" | "lg"; values: string[] }) {
  return (
    <div
      data-slot="field"
      data-testid={`${size}-${values.length}`}
      className={row[size]}
      style={{ width: 240, border: "1px solid", boxSizing: "border-box" }}
    >
      {values.map((value) => (
        <span key={value} data-slot="chip" className={`${chip} ${tone.default} ${sizes[size]}`}>
          <span data-slot="chip-label" className={label} title={value}>
            {value}
          </span>
          <button
            type="button"
            data-slot="chip-remove"
            className={remove}
            aria-label={`Remove ${value}`}
          />
        </span>
      ))}
    </div>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <main>
    {(["sm", "md", "lg"] as const).map((size) => (
      <div key={size}>
        <Input size={size} aria-label={size} />
        <Field size={size} values={["Bath"]} />
        <Field size={size} values={["Bath", word, "Rome"]} />
      </div>
    ))}
  </main>,
);
