import { AddOnGroup, AddOnOption, AddOnPicker } from "glowyx-ui";

export default function AddOnPickerNested() {
  return (
    <AddOnPicker
      currency="EUR"
      locale="en-IE"
      className="max-w-md"
      defaultValue={{ drink: { lemonade: 1 }, "lemonade-size": { large: 1 } }}
    >
      <AddOnGroup name="drink" label="A drink with it?" max={1}>
        <AddOnOption value="water" label="Tap water" />
        <AddOnOption value="lemonade" label="Homemade lemonade" price="2.80">
          <AddOnGroup name="lemonade-size" label="Size" min={1} max={1}>
            <AddOnOption value="small" label="Small, 0.3 l" />
            <AddOnOption value="large" label="Large, 0.5 l" price="0.90" />
          </AddOnGroup>
          <AddOnGroup name="lemonade-extras" label="In the glass">
            <AddOnOption value="mint" label="Fresh mint" />
            <AddOnOption value="no-ice" label="No ice" />
          </AddOnGroup>
        </AddOnOption>
        <AddOnOption value="coffee" label="Coffee" price="2.40">
          <AddOnGroup name="coffee-milk" label="Milk" max={1}>
            <AddOnOption value="cow" label="Cow's milk" />
            <AddOnOption value="oat" label="Oat milk" price="0.40" />
          </AddOnGroup>
        </AddOnOption>
      </AddOnGroup>
    </AddOnPicker>
  );
}
