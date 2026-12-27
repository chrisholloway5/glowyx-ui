import {
  AnimatedArchiveIcon,
  AnimatedAttachmentIcon,
  AnimatedClipboardIcon,
  AnimatedFileCheckIcon,
  AnimatedFileIcon,
  AnimatedFilePlusIcon,
  AnimatedFileTextIcon,
  AnimatedFolderIcon,
  AnimatedFolderPlusIcon,
  AnimatedPrinterIcon,
} from "glowyx-ui";

const icons = [
  { name: "File", Icon: AnimatedFileIcon },
  { name: "Notes", Icon: AnimatedFileTextIcon },
  { name: "New file", Icon: AnimatedFilePlusIcon },
  { name: "Checked", Icon: AnimatedFileCheckIcon },
  { name: "Folder", Icon: AnimatedFolderIcon },
  { name: "New folder", Icon: AnimatedFolderPlusIcon },
  { name: "Archive", Icon: AnimatedArchiveIcon },
  { name: "Clipboard", Icon: AnimatedClipboardIcon },
  { name: "Attach", Icon: AnimatedAttachmentIcon },
  { name: "Print", Icon: AnimatedPrinterIcon },
];

export default function AnimatedFilesBasic() {
  return (
    <ul className="grid w-full max-w-lg grid-cols-2 gap-2 text-sm sm:grid-cols-5">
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
