// The browser's own answers to Enter, of which jsdom has few, and those of the library's controls.
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  Checkbox,
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  DatePicker,
  DatePickerContent,
  DatePickerField,
  NumberField,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Slider,
  Switch,
  TagsInput,
} from "glowyx-ui";
import { useRef, useState } from "react";
import { useEnterToNext } from "../../src/hooks/use-enter-to-next.js";

const gates = { north: "North", south: "South" };

export function Gate() {
  const form = useRef<HTMLFormElement>(null);
  const [sent, setSent] = useState<string[]>([]);
  useEnterToNext(form);
  return (
    <form
      ref={form}
      style={{ display: "grid", gap: 12, width: 240, padding: 20 }}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(
          event.currentTarget,
          (event.nativeEvent as SubmitEvent).submitter,
        );
        setSent([...sent, [...data].map(([name, value]) => `${name}=${value}`).join("&")]);
      }}
    >
      <input name="plate" aria-label="Plate" defaultValue="KA 204" />
      <Select name="gate" items={gates} defaultValue="north">
        <SelectTrigger aria-label="Gate">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="north">North</SelectItem>
          <SelectItem value="south">South</SelectItem>
        </SelectContent>
      </Select>
      <Checkbox name="cooled" aria-label="Cooled" />
      <label>
        <input type="radio" name="size" value="small" /> Small
      </label>
      <label>
        <input type="radio" name="size" value="large" defaultChecked /> Large
      </label>
      <input name="weight" type="number" aria-label="Weight" defaultValue="12" />
      <button type="submit" name="how" value="now">
        Send
      </button>
      <output>{sent.join(" ")}</output>
    </form>
  );
}

const towns = ["Bergen", "Berlin", "Bern"];
const fruits = ["Apple", "Apricot", "Banana"];

/** The library's other fields, one after the other. */
export function Others() {
  const form = useRef<HTMLFormElement>(null);
  const [sent, setSent] = useState(0);
  useEnterToNext(form);
  return (
    <form
      ref={form}
      style={{ display: "grid", gap: 12, width: 280, padding: 20 }}
      onSubmit={(event) => {
        event.preventDefault();
        setSent(sent + 1);
      }}
    >
      <Autocomplete items={towns} name="town">
        <AutocompleteInput aria-label="Town" />
        <AutocompleteContent>
          <AutocompleteList>
            {(town: string) => (
              <AutocompleteItem key={town} value={town}>
                {town}
              </AutocompleteItem>
            )}
          </AutocompleteList>
        </AutocompleteContent>
      </Autocomplete>
      <Combobox items={fruits} name="fruit">
        <ComboboxInput aria-label="Fruit" />
        <ComboboxContent>
          <ComboboxList>
            {(fruit: string) => (
              <ComboboxItem key={fruit} value={fruit}>
                {fruit}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <NumberField name="guests" aria-label="Guests" defaultValue={2} locale="en-US" />
      <RadioGroup name="plan" defaultValue="pro" aria-label="Plan">
        <RadioGroupItem value="starter" aria-label="Starter" />
        <RadioGroupItem value="pro" aria-label="Pro" />
        <RadioGroupItem value="team" aria-label="Team" />
      </RadioGroup>
      <Slider name="volume" defaultValue={40} aria-label="Volume" />
      <TagsInput name="words" aria-label="Words" defaultValue={["rye"]} />
      <DatePicker name="day" locale="en-GB">
        <DatePickerField aria-label="Day" />
        <DatePickerContent />
      </DatePicker>
      <Switch name="news" aria-label="News" />
      <table>
        <tbody>
          <tr aria-expanded="true">
            <td>
              <input name="note" aria-label="Note" />
            </td>
          </tr>
        </tbody>
      </table>
      <input name="end" aria-label="End" />
      <button type="submit">Send</button>
      <output>{sent}</output>
    </form>
  );
}
