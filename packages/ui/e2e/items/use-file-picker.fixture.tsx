import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  useFilePicker,
} from "glowyx-ui";
import { useState } from "react";

/** A button in a dialog, one in a popover and one in a menu, which all open the same dialog of files. */
export function Places() {
  const [said, setSaid] = useState("nothing yet");
  const { open } = useFilePicker({
    onFiles: (files) => setSaid(files.map((file) => file.name).join()),
    onCancel: () => setSaid("no choice"),
  });
  return (
    <>
      <Dialog>
        <DialogTrigger render={<Button />}>Dialog</DialogTrigger>
        <DialogContent>
          <DialogTitle>A note</DialogTitle>
          <Button onClick={() => void open()}>Attach here</Button>
        </DialogContent>
      </Dialog>
      <Popover>
        <PopoverTrigger render={<Button />}>Popover</PopoverTrigger>
        <PopoverContent aria-label="More">
          <Button onClick={() => void open()}>Attach here</Button>
        </PopoverContent>
      </Popover>
      <Menu>
        <MenuTrigger render={<Button />}>Menu</MenuTrigger>
        <MenuContent>
          <MenuItem onClick={() => void open()}>Attach here</MenuItem>
        </MenuContent>
      </Menu>
      <output>{said}</output>
    </>
  );
}
