import {
  SpeedDial,
  SpeedDialContent,
  SpeedDialItem,
  SpeedDialLinkItem,
  SpeedDialTrigger,
} from "glowyx-ui";
import { FileTextIcon, FolderPlusIcon, UploadIcon } from "lucide-react";

export default function SpeedDialBasic() {
  return (
    // Stands for the screen. In an app, leave out strategy: the button is fixed to the window.
    <div className="relative h-80 w-full max-w-md rounded-lg border border-border">
      <SpeedDial>
        <SpeedDialTrigger strategy="absolute" aria-label="Create" />
        <SpeedDialContent>
          <SpeedDialLinkItem href="#new" icon={<FileTextIcon />}>
            Document
          </SpeedDialLinkItem>
          <SpeedDialItem icon={<FolderPlusIcon />}>Folder</SpeedDialItem>
          <SpeedDialItem icon={<UploadIcon />}>Upload files</SpeedDialItem>
        </SpeedDialContent>
      </SpeedDial>
      <p className="p-6 text-muted-foreground text-sm">No documents yet.</p>
    </div>
  );
}
