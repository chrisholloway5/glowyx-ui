import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  useFocusWithin,
} from "glowyx-ui";
import { useRef, useState } from "react";

const answers = { yes: "Yes", no: "No" };

export function Page() {
  const group = useRef<HTMLDivElement>(null);
  const [calls, setCalls] = useState<string[]>([]);
  const [there, setThere] = useState(true);
  const say = (call: string) => setCalls((before) => [...before, call]);
  const within = useFocusWithin(group, {
    onEnter: () => say("enter"),
    onLeave: (event) => say(event ? "leave" : "gone"),
  });
  const visible = useFocusWithin(group, { visible: true });
  return (
    <div>
      <div ref={group} style={{ padding: 20 }}>
        <label>
          Day <input />
        </label>
        <label>
          Month <input />
        </label>
        <Select items={answers} defaultValue="yes">
          <SelectTrigger aria-label="Answer">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="yes">Yes</SelectItem>
            <SelectItem value="no">No</SelectItem>
          </SelectContent>
        </Select>
        {there && (
          <button type="button" onClick={() => setThere(false)}>
            Remove
          </button>
        )}
        <iframe title="Map" srcDoc="<button>In the frame</button>" style={{ height: 60 }} />
      </div>
      <button type="button">Save</button>
      <p data-testid="text">Plain text</p>
      <output data-testid="within">{`${within}`}</output>
      <output data-testid="visible">{`${visible}`}</output>
      <output data-testid="calls">{calls.join(" ")}</output>
    </div>
  );
}
