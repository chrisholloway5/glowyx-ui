// Popovers with an arrow, a long body and the width of their trigger: popover-layout.spec.ts measures them.
import {
  Button,
  DirectionProvider,
  Popover,
  PopoverArrow,
  PopoverBody,
  PopoverContent,
  type PopoverContentProps,
  PopoverFooter,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "glowyx-ui";
import { type CSSProperties, useState } from "react";
import { createRoot } from "react-dom/client";

const rows = Array.from({ length: 40 }, (_, i) => `Row ${i + 1}`);

function Pop({
  name,
  at,
  children,
  ...props
}: PopoverContentProps & { name: string; at: CSSProperties }) {
  return (
    <div style={{ position: "absolute", ...at }}>
      <Popover>
        <PopoverTrigger render={<Button />}>{name}</PopoverTrigger>
        <PopoverContent {...props}>
          {children ?? <PopoverTitle>{`About ${name}`}</PopoverTitle>}
          <PopoverArrow />
        </PopoverContent>
      </Popover>
    </div>
  );
}

function Grows() {
  const [width, setWidth] = useState(240);
  return (
    <div style={{ position: "absolute", left: 40, top: 300 }}>
      <Popover>
        <PopoverTrigger render={<Button style={{ width }} />}>Grows</PopoverTrigger>
        <PopoverContent size="trigger">
          <Button onClick={() => setWidth(width === 240 ? 330 : 60)}>Change</Button>
        </PopoverContent>
      </Popover>
    </div>
  );
}

function App() {
  return (
    <main style={{ height: 2000 }}>
      <Pop name="Long" at={{ left: 300, top: 60 }}>
        <PopoverHeader showCloseButton>
          <PopoverTitle>Long</PopoverTitle>
        </PopoverHeader>
        <PopoverBody>
          {rows.map((row) => (
            <p key={row}>{row}</p>
          ))}
        </PopoverBody>
        <PopoverFooter>
          <Button>Apply</Button>
        </PopoverFooter>
      </Pop>
      {/* No room above it, and none to its left. */}
      <Pop name="Corner" at={{ left: 20, top: 5 }} side="top" />
      <Pop name="Start" at={{ left: 500, top: 60 }} align="start" size="lg" />
      <DirectionProvider direction="rtl">
        <div dir="rtl">
          <Pop name="Side" at={{ left: 400, top: 200 }} side="inline-end" size="sm" />
        </div>
      </DirectionProvider>
      <Grows />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
