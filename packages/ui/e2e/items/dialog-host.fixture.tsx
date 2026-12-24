// Dialogs opened from code, from a button, a menu and each other: dialog-host.spec.ts watches them come and
// go, and where focus ends up.
import {
  Button,
  Dialog,
  DialogContent,
  DialogHost,
  DialogTitle,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  openDialog,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const ask = (title: string): Promise<string | undefined> =>
  openDialog<string>(({ close, ...dialog }) => (
    <Dialog {...dialog}>
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        <Button onClick={() => close(`Yes to ${title}`)}>Yes</Button>
        <Button onClick={() => void ask("Second")}>Another</Button>
      </DialogContent>
    </Dialog>
  ));

function App() {
  const [answer, setAnswer] = useState("");
  return (
    <main>
      <Button onClick={async () => setAnswer((await ask("First")) ?? "Dismissed")}>Ask</Button>
      <Button
        onClick={async () => {
          await ask("Question 1");
          await ask("Question 2");
        }}
      >
        Ask twice
      </Button>
      <Menu>
        <MenuTrigger render={<Button />}>Actions</MenuTrigger>
        <MenuContent>
          <MenuItem onClick={() => ask("From the menu")}>Open</MenuItem>
        </MenuContent>
      </Menu>
      <output>{answer}</output>
      <DialogHost />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
