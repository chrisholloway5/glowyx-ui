import { Button, Menu, MenuContent, MenuItem, MenuTrigger } from "glowyx-ui";
import { createRoot } from "react-dom/client";
import { useCopy } from "../../src/hooks/use-copy.js";

const later = (text: string, ms: number) => () =>
  new Promise<string>((resolve) => setTimeout(() => resolve(text), ms));

function CopyItem() {
  const { copy } = useCopy();
  return (
    <MenuItem
      onClick={async (event) => {
        const done = await copy(later("from the menu", 400), { near: event.currentTarget });
        document.body.dataset.copied = String(done);
      }}
    >
      Copy link
    </MenuItem>
  );
}

function TwoSpeeds() {
  const { copy, status } = useCopy({ resetAfter: Number.POSITIVE_INFINITY });
  return (
    <>
      <Button onClick={() => copy(later("slow", 600))}>Slow</Button>
      <Button onClick={() => copy(later("quick", 50))}>Quick</Button>
      <p role="status">{status}</p>
    </>
  );
}

function App() {
  return (
    <>
      <input aria-label="Paste here" />
      <Menu>
        <MenuTrigger render={<Button />}>More</MenuTrigger>
        <MenuContent>
          <CopyItem />
        </MenuContent>
      </Menu>
      <TwoSpeeds />
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
