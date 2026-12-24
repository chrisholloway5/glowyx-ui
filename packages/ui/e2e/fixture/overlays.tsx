// Overlays opened from one another, with toasts on top. overlays.spec.ts opens them by name: the
// Drawer in a Dialog is "Dialog > Drawer".
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogTrigger,
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Toaster,
  toast,
} from "glowyx-ui";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    show: typeof toast;
  }
}
window.show = toast;

const frames = ["Dialog", "Alert Dialog", "Drawer", "Popover"] as const;
const cities = ["Amsterdam", "Berlin", "Cairo"];

function Frame({ kind, name }: { kind: (typeof frames)[number]; name: string }) {
  const inside: ReactNode = (
    <>
      <input aria-label={`Note in ${name}`} />
      {!name.includes(">") && <Overlays within={`${name} > `} />}
    </>
  );
  switch (kind) {
    case "Dialog":
      return (
        <Dialog>
          <DialogTrigger>{name}</DialogTrigger>
          <DialogContent>
            <DialogTitle>{name}</DialogTitle>
            {inside}
          </DialogContent>
        </Dialog>
      );
    case "Alert Dialog":
      return (
        <AlertDialog>
          <AlertDialogTrigger>{name}</AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogTitle>{name}</AlertDialogTitle>
            {inside}
          </AlertDialogContent>
        </AlertDialog>
      );
    case "Drawer":
      return (
        <Drawer>
          <DrawerTrigger>{name}</DrawerTrigger>
          <DrawerContent>
            <DrawerTitle>{name}</DrawerTitle>
            {inside}
          </DrawerContent>
        </Drawer>
      );
    case "Popover":
      return (
        <Popover>
          <PopoverTrigger>{name}</PopoverTrigger>
          <PopoverContent>
            <PopoverTitle>{name}</PopoverTitle>
            {inside}
          </PopoverContent>
        </Popover>
      );
  }
}

function Overlays({ within = "" }: { within?: string }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {frames.map((kind) => (
        <Frame key={kind} kind={kind} name={within + kind} />
      ))}
      <Menu>
        <MenuTrigger>{`${within}Menu`}</MenuTrigger>
        <MenuContent>
          <MenuItem>Rename</MenuItem>
        </MenuContent>
      </Menu>
      <Select items={cities.map((city) => ({ value: city, label: city }))}>
        <SelectTrigger aria-label={`${within}Select`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {cities.map((city) => (
            <SelectItem key={city} value={city}>
              {city}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Combobox items={cities}>
        <ComboboxInput aria-label={`${within}Combobox`} />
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
    </div>
  );
}

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <>
      <Overlays />
      <Toaster timeout={0} />
    </>,
  );
