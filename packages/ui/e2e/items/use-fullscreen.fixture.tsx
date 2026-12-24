// A box that goes over the whole screen, with a list that opens in it.
import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  useFullscreen,
} from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

function Player({ onLeave }: { onLeave: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const { supported, active, toggle } = useFullscreen(box);
  return (
    <div ref={box} data-testid="box" style={{ background: "white" }}>
      <output>{active ? "over the screen" : "in the page"}</output>
      <Button disabled={!supported} onClick={toggle}>
        Full screen
      </Button>
      <Button onClick={onLeave}>Close the player</Button>
      <Select defaultValue="1">
        <SelectTrigger aria-label="Speed">
          <SelectValue />
        </SelectTrigger>
        <SelectContent container={box}>
          <SelectItem value="1">1</SelectItem>
          <SelectItem value="2">2</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

function Page() {
  const [shown, setShown] = useState(true);
  return <main>{shown ? <Player onLeave={() => setShown(false)} /> : <p>Closed</p>}</main>;
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Page />);
