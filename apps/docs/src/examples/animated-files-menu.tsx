import {
  AnimatedClipboardIcon,
  AnimatedFileTextIcon,
  AnimatedFolderPlusIcon,
  AnimatedPrinterIcon,
  Button,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "glowyx-ui";

export default function AnimatedFilesMenu() {
  return (
    <Menu>
      <MenuTrigger render={<Button variant="outline" />}>File</MenuTrigger>
      <MenuContent>
        <MenuItem>
          <AnimatedFileTextIcon /> New document
        </MenuItem>
        <MenuItem>
          <AnimatedFolderPlusIcon /> New folder
        </MenuItem>
        <MenuItem>
          <AnimatedClipboardIcon /> New from the clipboard
        </MenuItem>
        <MenuSeparator />
        <MenuItem>
          <AnimatedPrinterIcon /> Print
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
