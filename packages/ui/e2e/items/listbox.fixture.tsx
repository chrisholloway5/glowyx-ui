import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Field,
  FieldLabel,
  Listbox,
  ListboxGroup,
  ListboxGroupLabel,
  ListboxItem,
  ListboxSearch,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const numbers = Array.from({ length: 40 }, (_, i) => `Item ${i + 1}`);
const rows = numbers.map((name) => (
  <ListboxItem key={name} value={name} disabled={name === "Item 5"}>
    {name}
  </ListboxItem>
));

createRoot(document.getElementById("root") as HTMLElement).render(
  <div style={{ width: 280, padding: 24, height: 2400 }}>
    <Field>
      <FieldLabel>One</FieldLabel>
      <Listbox defaultValue="Item 30" maxHeight={200}>
        <ListboxGroup>
          <ListboxGroupLabel>All of them</ListboxGroupLabel>
          {rows}
        </ListboxGroup>
      </Listbox>
    </Field>
    <Listbox aria-label="Files" multiple="extended" maxHeight={200}>
      {rows}
    </Listbox>
    <Listbox
      aria-label="Searched"
      maxHeight={200}
      search={<ListboxSearch aria-label="Find an item" />}
    >
      {rows}
    </Listbox>
    <Listbox aria-label="Across" orientation="horizontal">
      {rows}
    </Listbox>
    <Listbox aria-label="Short">{rows.slice(0, 2)}</Listbox>
    <Dialog>
      <DialogTrigger>Open</DialogTrigger>
      <DialogContent>
        <DialogTitle>Choose</DialogTitle>
        <Listbox aria-label="In a dialog" defaultValue="Item 20" maxHeight={200}>
          {rows}
        </Listbox>
      </DialogContent>
    </Dialog>
  </div>,
);
