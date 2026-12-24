"use client";

import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Field,
  FieldLabel,
  hotkeyAria,
  hotkeyParts,
  Input,
  isApple,
  Kbd,
  useHotkey,
  useHydrated,
} from "glowyx-ui";
import { useState } from "react";

export default function UseHotkeyBasic() {
  const [open, setOpen] = useState(false);
  useHotkey("mod+k", () => setOpen(true));
  // A server doesn't know the keyboard, so ⌘ appears once the page is awake.
  const apple = useHydrated() && isApple();

  return (
    <>
      <Button
        variant="outline"
        aria-keyshortcuts={hotkeyAria("mod+k")}
        onClick={() => setOpen(true)}
      >
        Search
        <Kbd aria-hidden="true">{hotkeyParts("mod+k", apple ? "apple" : "other").join(" ")}</Kbd>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Search the recipes</DialogTitle>
          </DialogHeader>
          <Field>
            <FieldLabel>What would you like to cook?</FieldLabel>
            <Input type="search" />
          </Field>
        </DialogContent>
      </Dialog>
    </>
  );
}
