import {
  AnimatedCloudDownloadIcon,
  AnimatedCloudUploadIcon,
  AnimatedDownloadIcon,
  AnimatedExportIcon,
  AnimatedImportIcon,
  AnimatedRedoIcon,
  AnimatedRefreshIcon,
  AnimatedSendIcon,
  AnimatedShareIcon,
  AnimatedSyncIcon,
  AnimatedUndoIcon,
  AnimatedUploadIcon,
} from "glowyx-ui";

const icons = [
  { name: "Download", Icon: AnimatedDownloadIcon },
  { name: "Upload", Icon: AnimatedUploadIcon },
  { name: "Restore", Icon: AnimatedCloudDownloadIcon },
  { name: "Back up", Icon: AnimatedCloudUploadIcon },
  { name: "Send", Icon: AnimatedSendIcon },
  { name: "Share", Icon: AnimatedShareIcon },
  { name: "Import", Icon: AnimatedImportIcon },
  { name: "Export", Icon: AnimatedExportIcon },
  { name: "Refresh", Icon: AnimatedRefreshIcon },
  { name: "Sync", Icon: AnimatedSyncIcon },
  { name: "Undo", Icon: AnimatedUndoIcon },
  { name: "Redo", Icon: AnimatedRedoIcon },
];

export default function AnimatedTransfersBasic() {
  return (
    <ul className="grid w-full max-w-2xl grid-cols-2 gap-2 text-sm sm:grid-cols-4 md:grid-cols-6">
      {icons.map(({ name, Icon }) => (
        // The whole tile plays its icon.
        <li
          key={name}
          data-icon-trigger
          className="flex min-w-0 flex-col items-center gap-3 rounded-lg px-2 py-4 text-center hover:bg-muted"
        >
          <Icon size={32} />
          {name}
        </li>
      ))}
    </ul>
  );
}
