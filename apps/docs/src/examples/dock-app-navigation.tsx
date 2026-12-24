import { Dock, DockItem } from "glowyx-ui";
import { FolderOpen, House, Inbox, Search, Settings } from "lucide-react";

export default function DockAppNavigation() {
  return (
    <Dock label="App" className="mt-6">
      <DockItem href="#home" label="Home" aria-current="page">
        <House />
      </DockItem>
      <DockItem href="#search" label="Search">
        <Search />
      </DockItem>
      <DockItem href="#projects" label="Projects">
        <FolderOpen />
      </DockItem>
      <DockItem href="#inbox" label="Inbox">
        <Inbox />
      </DockItem>
      <DockItem href="#settings" label="Settings">
        <Settings />
      </DockItem>
    </Dock>
  );
}
