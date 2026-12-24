// A menubar as an editor has it, in a box whose width a test sets.
import {
  Menubar,
  MenubarMenu,
  MenubarTrigger,
  MenuContent,
  MenuItem,
  MenuSub,
  MenuSubTrigger,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <div id="box" style={{ width: 600 }}>
    <Menubar label="Document">
      <MenubarMenu>
        <MenubarTrigger>File</MenubarTrigger>
        <MenuContent>
          <MenuItem>New</MenuItem>
          <MenuSub>
            <MenuSubTrigger>Export</MenuSubTrigger>
            <MenuContent>
              <MenuItem>PDF</MenuItem>
            </MenuContent>
          </MenuSub>
        </MenuContent>
      </MenubarMenu>
      {["Edit", "View", "Insert", "Format"].map((word) => (
        <MenubarMenu key={word}>
          <MenubarTrigger>{word}</MenubarTrigger>
          <MenuContent>
            <MenuItem>{word} one</MenuItem>
            <MenuSub>
              <MenuSubTrigger>{word} more</MenuSubTrigger>
              <MenuContent>
                <MenuItem>{word} deep</MenuItem>
              </MenuContent>
            </MenuSub>
          </MenuContent>
        </MenubarMenu>
      ))}
    </Menubar>
  </div>,
);
