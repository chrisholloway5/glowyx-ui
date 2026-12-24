import { AddOnGroup, AddOnOption, AddOnPicker } from "glowyx-ui";

export default function AddOnPickerIncluded() {
  return (
    <AddOnPicker
      currency="EUR"
      locale="en-IE"
      layout="chips"
      className="max-w-md"
      defaultValue={{ toppings: { avocado: 1, edamame: 1 } }}
    >
      <AddOnGroup name="toppings" label="Toppings for your bowl" max={6} included={3}>
        <AddOnOption value="edamame" label="Edamame" price="1.20" />
        <AddOnOption value="avocado" label="Avocado" price="1.80" />
        <AddOnOption value="mango" label="Mango" price="1.40" />
        <AddOnOption value="radish" label="Radish" price="0.80" />
        <AddOnOption value="seaweed" label="Seaweed" price="1.20" />
        <AddOnOption value="peanuts" label="Peanuts" price="0.80" />
        <AddOnOption value="ginger" label="Pickled ginger" price="0.60" />
      </AddOnGroup>
    </AddOnPicker>
  );
}
