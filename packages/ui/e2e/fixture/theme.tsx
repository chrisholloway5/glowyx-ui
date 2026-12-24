// What theme.spec.ts measures: parts that take their colours, corners and shadows from the tokens.
import {
  Button,
  Card,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Input,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

function App() {
  return (
    <>
      <Card>Plan</Card>
      <Input type="date" aria-label="Starts" />
      <Popover>
        <PopoverTrigger>Filters</PopoverTrigger>
        <PopoverContent>
          <PopoverTitle>Filters</PopoverTitle>
        </PopoverContent>
      </Popover>
      <Dialog>
        <DialogTrigger render={<Button />}>Delete</DialogTrigger>
        <DialogContent>
          <DialogTitle>Delete the invoice?</DialogTitle>
        </DialogContent>
      </Dialog>
    </>
  );
}

const root = document.getElementById("root") as HTMLElement;
createRoot(root).render(<App />);

/** The same stylesheet inside a shadow root, as a widget on someone else's page has it. */
const host = document.createElement("div");
host.id = "widget";
const shadow = host.attachShadow({ mode: "open" });
const styles = document.createElement("style");
styles.textContent = document.querySelector("style")?.textContent ?? "";
const inside = document.createElement("div");
shadow.append(styles, inside);
document.body.append(host);
createRoot(inside).render(<Button>Subscribe</Button>);
