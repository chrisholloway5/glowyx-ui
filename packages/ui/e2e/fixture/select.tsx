// Selects in the states that only a browser can show: select.spec.ts opens this page.
import {
  Select,
  SelectContent,
  SelectItem,
  type SelectProps,
  SelectTrigger,
  type SelectTriggerProps,
  SelectValue,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const fruits = [
  { value: "apple", label: "Apple" },
  { value: "pear", label: "Pear" },
  { value: "plum", label: "Plum" },
];

type FruitProps = SelectProps<string> & {
  label: string;
  trigger?: Omit<SelectTriggerProps, "aria-label">;
};

function Fruit({ label, trigger, ...props }: FruitProps) {
  return (
    <Select items={fruits} {...props}>
      <SelectTrigger aria-label={label} {...trigger}>
        <SelectValue placeholder="Pick a fruit" />
      </SelectTrigger>
      <SelectContent>
        {fruits.map((fruit) => (
          <SelectItem key={fruit.value} value={fruit.value} disabled={fruit.value === "plum"}>
            {fruit.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function App() {
  return (
    <main style={{ display: "grid", gap: 16, width: 320 }}>
      <Fruit label="Default" />
      <Fruit label="Small" trigger={{ size: "sm" }} />
      <Fruit label="Middle" trigger={{ size: "md" }} />
      <Fruit label="Large" trigger={{ size: "lg" }} />
      <Fruit label="Read-only" readOnly defaultValue="apple" />
      <Fruit label="Invalid" trigger={{ "aria-invalid": true }} />
      <Fruit label="Disabled" disabled />
      <Fruit label="Chosen" defaultValue="apple" />
      <form action={async () => {}} aria-label="Order">
        <Fruit label="In a form" name="fruit" defaultValue="apple" />
      </form>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
