import { AddOnGroup, AddOnOption, AddOnPicker, Form } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type addOnPicker from "../content/items/add-on-picker.ts";

type Combination = CombinationOf<typeof addOnPicker>;

const chosen: Record<Combination["state"], Record<string, number>> = {
  open: {},
  "rule met": { olives: 1 },
  "at the limit": { olives: 1, feta: 1 },
  "missing a choice": {},
};

/** An error by the group's name shows what is missing, as a form does that has been sent. */
const errors = { extras: "Choose one" };

export default function AddOnPickerVariant({ layout, type, size, state }: Combination) {
  return (
    <Form
      aria-label="Extras"
      className="w-80 max-w-full"
      errors={state === "missing a choice" ? errors : undefined}
    >
      <AddOnPicker
        currency="EUR"
        locale="en-IE"
        layout={layout}
        size={size}
        defaultValue={{ extras: chosen[state] }}
      >
        <AddOnGroup name="extras" label="Extras" type={type} min={1} max={2}>
          <AddOnOption value="olives" label="Olives" price="1.50" />
          <AddOnOption value="feta" label="Feta" price="2.00" />
        </AddOnGroup>
      </AddOnPicker>
    </Form>
  );
}
