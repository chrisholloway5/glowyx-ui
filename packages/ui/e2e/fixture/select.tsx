// Selects in the states that only a browser can show: select.spec.ts opens this page.
import {
  Field,
  FieldLabel,
  Input,
  Select,
  SelectContent,
  SelectFieldLabel,
  SelectItem,
  type SelectProps,
  SelectTrigger,
  type SelectTriggerProps,
  SelectValue,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { formAction } from "./form-action.ts";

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

/** A search with one text field and no button, which a browser submits on Enter. */
function Search() {
  const [searches, setSearches] = useState(0);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSearches(searches + 1);
      }}
    >
      <Input aria-label="Search" />
      <Fruit label="Filter" />
      <output>{searches} searches</output>
    </form>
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
      <form {...formAction(() => {})} aria-label="Order">
        <Fruit label="In a form" name="fruit" defaultValue="apple" />
      </form>
      <form>
        <Fruit label="Empty in a form" name="fruit" />
      </form>
      <Search />
      <Field disabled>
        <FieldLabel>Off input</FieldLabel>
        <Input />
      </Field>
      <Field disabled>
        <Select items={fruits}>
          <SelectFieldLabel>Off select</SelectFieldLabel>
          <SelectTrigger>
            <SelectValue placeholder="Pick a fruit" />
          </SelectTrigger>
        </Select>
      </Field>
      <Select items={fruits} defaultValue="apple">
        <SelectTrigger aria-label="With an icon">
          <svg aria-hidden="true" width="16" height="16" />
          <SelectValue />
        </SelectTrigger>
      </Select>
      <Fruit label="Narrow" trigger={{ style: { width: 48, marginInlineStart: 120 } }} />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
