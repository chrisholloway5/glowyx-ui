// The four lists that share popupClasses (Menu, Context Menu, Select and Combobox), each closed,
// with short items and with one long word. menus.spec.ts opens the one it needs.
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogTitle,
  Avatar,
  AvatarFallback,
  Badge,
  Button,
  Combobox,
  ComboboxContent,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxSeparator,
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
  DirectionProvider,
  Input,
  Kbd,
  Label,
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubTrigger,
  MenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  Sparkline,
} from "glowyx-ui";
import { FileIcon, TrashIcon } from "lucide-react";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const word = "Donaudampfschifffahrtselektrizitaetenhauptbetriebswerkbauunterbeamten2";

const items = (
  <>
    <MenuItem>
      Edit <MenuShortcut>⌘E</MenuShortcut>
    </MenuItem>
    <MenuItem disabled>
      Locked <MenuShortcut>⌘L</MenuShortcut>
    </MenuItem>
    <MenuSeparator />
    <MenuCheckboxItem defaultChecked>Grid</MenuCheckboxItem>
    <MenuRadioGroup defaultValue="name">
      <MenuRadioItem value="name">Name</MenuRadioItem>
    </MenuRadioGroup>
    <MenuSub>
      <MenuSubTrigger>Send to</MenuSubTrigger>
      <MenuContent>
        <MenuItem>Email</MenuItem>
      </MenuContent>
    </MenuSub>
    <MenuItem>
      Invite <Badge>New</Badge>
    </MenuItem>
    <MenuItem variant="destructive">
      <TrashIcon aria-hidden="true" /> Delete <MenuShortcut>⌘D</MenuShortcut>
    </MenuItem>
  </>
);

const longItems = (
  <>
    <MenuItem>
      {word} <MenuShortcut>Ctrl+Shift+K</MenuShortcut>
    </MenuItem>
    <MenuItem>
      Show the notification settings for everyone <MenuShortcut>Ctrl+Shift+N</MenuShortcut>
    </MenuItem>
    <MenuItem>
      <FileIcon aria-hidden="true" /> <span>{word}</span>
    </MenuItem>
    <MenuCheckboxItem defaultChecked>{word}</MenuCheckboxItem>
    <MenuSub>
      <MenuSubTrigger>
        <FileIcon aria-hidden="true" /> <span>{word}</span>
      </MenuSubTrigger>
    </MenuSub>
  </>
);

/** Two groups of the same options, for a Select or a Combobox. */
const cities = ["Porto", "Faro"];

/** Options with a second piece of text, in a list too narrow for both on one line. */
const countries = [
  ["United Arab Emirates", "+971"],
  ["Bosnia and Herzegovina", "+387"],
  ["Saint Vincent and the Grenadines", "+1784"],
];

/** An address wider than its row, with each thing that people put beside one. */
const mail = "anna.kowalska@example.com";
const avatar = (
  <Avatar>
    <AvatarFallback>AK</AvatarFallback>
  </Avatar>
);
const people = [
  <>
    {avatar} <span>{mail}</span>
  </>,
  <>
    {avatar}
    <div>
      <div>Anna</div>
      <div>{mail}</div>
    </div>
  </>,
  <>
    <span>{mail}</span> <Badge>Administrator</Badge>
  </>,
  <>
    {avatar} <span>{mail}</span> <Badge>Admin</Badge>
  </>,
  <>
    {avatar} <span>{mail}</span> <span>Admin</span>
  </>,
  <>
    <span>{mail}</span> <span>Administrator</span>
  </>,
  <>
    <FileIcon aria-hidden="true" /> <span>{mail}</span> <span>12 KB</span>
  </>,
];

/** A label that takes two lines, with a mark of a set size and no text, or a key, beside it. */
const status = "Waiting for an answer from the customer";
const dot = (
  <span data-testid="dot" style={{ width: 10, height: 10, borderRadius: 5, background: "teal" }} />
);
/** The same dot, with words for screen readers inside. */
const namedDot = (
  <span data-testid="dot" style={{ width: 10, height: 10, borderRadius: 5, background: "teal" }}>
    <span className="sr-only">Unread</span>
  </span>
);
const statuses = [
  <>
    {dot} {status}
  </>,
  <>
    {dot} <span>{status}</span>
  </>,
  <>
    {status} {dot}
  </>,
  <>
    <span>{status}</span> {dot}
  </>,
  <>
    <FileIcon aria-hidden="true" /> {status} {dot}
  </>,
  <>
    {namedDot} {status}
  </>,
  <>
    {status} {namedDot}
  </>,
  <>
    {status} <Kbd>Ctrl</Kbd>
  </>,
];

/** A menu item that asks before it acts: the item's own onClick opens the dialog. */
function DeleteMenu() {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <Menu>
        <MenuTrigger>File</MenuTrigger>
        <MenuContent>
          <MenuItem variant="destructive" onClick={() => setAsking(true)}>
            Delete file
          </MenuItem>
        </MenuContent>
      </Menu>
      <AlertDialog open={asking} onOpenChange={setAsking}>
        <AlertDialogContent>
          <AlertDialogTitle>Delete this file?</AlertDialogTitle>
          <AlertDialogClose render={<Button variant="outline" />}>Cancel</AlertDialogClose>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function App() {
  return (
    <main style={{ display: "grid", gap: 16, width: 200, justifyItems: "start" }}>
      <Menu>
        <MenuTrigger>Options</MenuTrigger>
        <MenuContent>{items}</MenuContent>
      </Menu>
      <ContextMenu>
        <ContextMenuTrigger>Report.pdf</ContextMenuTrigger>
        <ContextMenuContent>{items}</ContextMenuContent>
      </ContextMenu>
      <Select>
        <SelectTrigger aria-label="Fruit">
          <SelectValue placeholder="Pick a fruit" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="apple">Apple</SelectItem>
          <SelectItem value="banana" disabled>
            Banana
          </SelectItem>
          <SelectSeparator />
          <SelectGroup>
            <SelectGroupLabel>Dried</SelectGroupLabel>
            <SelectItem value="date">Date</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
      <Combobox defaultValue="Porto">
        <ComboboxInput aria-label="City" />
        <ComboboxContent>
          <ComboboxList>
            <ComboboxGroup>
              <ComboboxGroupLabel>Portugal</ComboboxGroupLabel>
              {cities.map((city) => (
                <ComboboxItem key={city} value={city} disabled={city === "Faro"}>
                  {city}
                </ComboboxItem>
              ))}
            </ComboboxGroup>
            <ComboboxSeparator />
            <ComboboxItem value="Vigo">Vigo</ComboboxItem>
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <Menu>
        <MenuTrigger>Long menu</MenuTrigger>
        <MenuContent>{longItems}</MenuContent>
      </Menu>
      <ContextMenu>
        <ContextMenuTrigger>Long area</ContextMenuTrigger>
        <ContextMenuContent>{longItems}</ContextMenuContent>
      </ContextMenu>
      <Select>
        <SelectTrigger aria-label="Long select">
          <SelectValue placeholder="Pick a word" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="short">Short</SelectItem>
          <SelectItem value={word}>{word}</SelectItem>
          <SelectItem value="icon">
            <FileIcon aria-hidden="true" /> Report
          </SelectItem>
          <SelectItem value="file">
            <FileIcon aria-hidden="true" /> {word}
          </SelectItem>
          <SelectItem value="mail">
            <FileIcon aria-hidden="true" /> <span>{word}</span>
          </SelectItem>
        </SelectContent>
      </Select>
      <Combobox>
        <ComboboxInput aria-label="Long combobox" />
        <ComboboxContent>
          <ComboboxList>
            <ComboboxItem value={word}>{word}</ComboboxItem>
            <ComboboxItem value="file">
              <FileIcon aria-hidden="true" /> <span>{word}</span>
            </ComboboxItem>
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <Combobox>
        <ComboboxInput aria-label="Country" />
        <ComboboxContent>
          <ComboboxList>
            {countries.map(([country, code]) => (
              <ComboboxItem key={country} value={country}>
                {country} <span>{code}</span>
              </ComboboxItem>
            ))}
            <ComboboxItem value="first">
              <span>+239</span> <span>São Tomé and Príncipe Islands</span>
            </ComboboxItem>
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <Combobox>
        <ComboboxInput aria-label="Person" />
        <ComboboxContent>
          <ComboboxList>
            {people.map((person, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: the list never changes
              <ComboboxItem key={index} value={String(index)}>
                {person}
              </ComboboxItem>
            ))}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <Combobox>
        <ComboboxInput aria-label="Status" />
        <ComboboxContent>
          <ComboboxList>
            {statuses.map((label, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: the list never changes
              <ComboboxItem key={index} value={String(index)}>
                {label}
              </ComboboxItem>
            ))}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <Menu>
        <MenuTrigger>Marks</MenuTrigger>
        <MenuContent>
          <MenuItem>
            <FileIcon aria-hidden="true" /> Plain
          </MenuItem>
          <MenuItem>
            Visits <Sparkline data={[3, 5, 4, 8]} aria-label="Visits, going up" />
          </MenuItem>
          <MenuCheckboxItem>
            <FileIcon aria-hidden="true" /> Check
          </MenuCheckboxItem>
          <MenuRadioGroup>
            <MenuRadioItem value="radio">
              <FileIcon aria-hidden="true" /> Radio
            </MenuRadioItem>
          </MenuRadioGroup>
        </MenuContent>
      </Menu>
      <Menu>
        <MenuTrigger>Keys</MenuTrigger>
        <MenuContent>
          <MenuItem>
            Preferences <MenuShortcut>Ctrl+Shift+P</MenuShortcut>
          </MenuItem>
          <MenuItem>
            New private window <MenuShortcut>Ctrl+Shift+N</MenuShortcut>
          </MenuItem>
          <MenuItem>
            Restart <MenuShortcut>Ctrl+Shift+Alt+Delete</MenuShortcut>
          </MenuItem>
          <MenuItem>
            <FileIcon aria-hidden="true" /> Downloads <MenuShortcut>Ctrl+Shift+J</MenuShortcut>
          </MenuItem>
          <MenuItem>
            <FileIcon aria-hidden="true" /> <span>Browsing history of today</span>{" "}
            <MenuShortcut>Ctrl+Shift+H</MenuShortcut>
          </MenuItem>
        </MenuContent>
      </Menu>
      <Popover>
        <PopoverTrigger>Size</PopoverTrigger>
        <PopoverContent aria-label="Size">
          <div style={{ display: "flex", gap: 8 }}>
            <Label htmlFor="width">Maximum</Label>
            <Input id="width" style={{ width: 240, flexShrink: 0 }} />
          </div>
          <p>{word}</p>
        </PopoverContent>
      </Popover>
      <DeleteMenu />
    </main>
  );
}

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <DirectionProvider direction={document.dir === "rtl" ? "rtl" : "ltr"}>
      <App />
    </DirectionProvider>,
  );
