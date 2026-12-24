import {
  Menubar,
  MenubarMenu,
  MenubarTrigger,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubTrigger,
} from "glowyx-ui";

export default function MenubarBasic() {
  return (
    <Menubar label="Letter" variant="framed">
      <MenubarMenu>
        <MenubarTrigger>File</MenubarTrigger>
        <MenuContent>
          <MenuItem>
            New letter <MenuShortcut>Ctrl+N</MenuShortcut>
          </MenuItem>
          <MenuItem>
            Open <MenuShortcut>Ctrl+O</MenuShortcut>
          </MenuItem>
          <MenuSub>
            <MenuSubTrigger>Export</MenuSubTrigger>
            <MenuContent>
              <MenuItem>PDF</MenuItem>
              <MenuItem>Plain text</MenuItem>
            </MenuContent>
          </MenuSub>
          <MenuSeparator />
          <MenuItem>
            Print <MenuShortcut>Ctrl+P</MenuShortcut>
          </MenuItem>
        </MenuContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>Edit</MenubarTrigger>
        <MenuContent>
          <MenuItem>
            Undo <MenuShortcut>Ctrl+Z</MenuShortcut>
          </MenuItem>
          <MenuItem disabled>
            Redo <MenuShortcut>Ctrl+Y</MenuShortcut>
          </MenuItem>
          <MenuSeparator />
          <MenuItem>
            Find <MenuShortcut>Ctrl+F</MenuShortcut>
          </MenuItem>
        </MenuContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>View</MenubarTrigger>
        <MenuContent>
          <MenuItem>Zoom in</MenuItem>
          <MenuItem>Zoom out</MenuItem>
          <MenuItem>Actual size</MenuItem>
        </MenuContent>
      </MenubarMenu>
    </Menubar>
  );
}
