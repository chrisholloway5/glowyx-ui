import { AddOnGroup, AddOnOption, AddOnPicker } from "glowyx-ui";

export default function AddOnPickerAmounts() {
  return (
    <AddOnPicker
      currency="EUR"
      locale="en-IE"
      className="max-w-md"
      defaultValue={{ dips: { garlic: 2, chilli: 1 } }}
    >
      <AddOnGroup name="dips" label="Dips" type="amounts" max={5} included={1}>
        <AddOnOption value="garlic" label="Garlic mayonnaise" price="0.90" detail="Contains egg" />
        <AddOnOption value="chilli" label="Sweet chilli" price="0.90" />
        <AddOnOption value="truffle" label="Truffle" price="1.60" max={2} />
        <AddOnOption value="ketchup" label="Ketchup" />
      </AddOnGroup>
    </AddOnPicker>
  );
}
