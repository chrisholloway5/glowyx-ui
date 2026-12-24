import { AddOnGroup, AddOnOption, AddOnPicker, Form } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function App() {
  return (
    <div style={{ display: "grid", gap: 24, width: 320 }}>
      <Form aria-label="Dish">
        <AddOnPicker currency="EUR" locale="en-IE">
          <AddOnGroup name="sauces" label="Sauces" type="amounts" max={2}>
            <AddOnOption value="garlic" label="Garlic" price="0.90" />
            <AddOnOption value="chilli" label="Chilli" price="0.90" />
          </AddOnGroup>
          <AddOnGroup name="drink" label="Drink" min={1} max={1}>
            <AddOnOption value="water" label="Water" />
            <AddOnOption value="latte" label="Latte" price="3.00">
              <AddOnGroup name="size" label="Size" min={1} max={1}>
                <AddOnOption value="small" label="Small" />
                <AddOnOption value="large" label="Large" price="0.50" />
              </AddOnGroup>
            </AddOnOption>
          </AddOnGroup>
        </AddOnPicker>
        <button type="submit">Send</button>
      </Form>
      <form aria-label="Plain">
        <AddOnPicker currency="EUR" locale="en-IE">
          <AddOnGroup name="sides" label="Sides" min={2}>
            <AddOnOption value="chips" label="Chips" />
            <AddOnOption value="salad" label="Salad" />
          </AddOnGroup>
        </AddOnPicker>
        <button type="submit">Send plainly</button>
      </form>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
