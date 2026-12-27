// The browser's own answers to Enter, of which jsdom has few, and those of the library's controls.
import { Checkbox, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "glowyx-ui";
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
