import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  SaveBar,
  type SaveBarProps,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Slider,
  Switch,
} from "glowyx-ui";
import { useState } from "react";

const pause = () => new Promise((done) => setTimeout(done, 400));
const cities = ["Bern", "Basel", "Geneva"];

function Settings({ rows = 14, ...props }: Partial<SaveBarProps> & { rows?: number }) {
  const [saves, setSaves] = useState(0);
  return (
    <>
      <output>{saves}</output>
      <a href="#/elsewhere" style={{ display: "block" }}>
        On this page
      </a>
      <a href="/elsewhere">Elsewhere</a>
      <form style={{ maxWidth: 480 }}>
        <Select name="plan" defaultValue="s" items={{ s: "Small", l: "Large" }}>
          <SelectTrigger aria-label="Plan">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="s">Small</SelectItem>
            <SelectItem value="l">Large</SelectItem>
          </SelectContent>
        </Select>
        <Switch aria-label="News" name="news" defaultChecked />
        <Slider aria-label="Volume" name="volume" defaultValue={40} />
        <Combobox items={cities} name="city" defaultValue="Bern">
          <ComboboxInput aria-label="City" />
          <ComboboxContent>
            <ComboboxList>
              {(city: string) => (
                <ComboboxItem key={city} value={city}>
                  {city}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
        {Array.from({ length: rows }, (_, i) => i + 1).map((i) => (
          <p key={i} style={{ margin: "24px 0" }}>
            <label>
              Field {i} <input name={`f${i}`} style={{ border: "1px solid" }} />
            </label>
          </p>
        ))}
        <SaveBar
          onSave={async () => {
            await pause();
            setSaves((now) => now + 1);
          }}
          {...props}
        />
      </form>
    </>
  );
}

export const Sticky = () => <Settings />;
export const Edge = () => <Settings variant="edge" />;
export const Fixed = () => <Settings strategy="fixed" />;

/** Sent by the browser itself, to a page of its own. */
export function Native() {
  return (
    <form action="/sent">
      <input aria-label="Name" name="name" />
      <SaveBar />
    </form>
  );
}
