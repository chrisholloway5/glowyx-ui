import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  FileTypeIcon,
  FolderToggleIcon,
} from "glowyx-ui";

const folders = [
  { name: "Photographs", open: true, files: ["harbour.jpg", "lighthouse.jpg"] },
  { name: "Contracts", open: false, files: ["lease.pdf", "insurance.pdf"] },
  { name: "Receipts", open: false, files: ["october.csv"] },
];

export default function OpenCloseIconsTree() {
  return (
    <ul className="w-full max-w-60 text-sm">
      {folders.map(({ name, open, files }) => (
        <li key={name}>
          <Collapsible defaultOpen={open}>
            {/* The icon needs no props: it follows the trigger's aria-expanded. */}
            <CollapsibleTrigger className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted">
              <FolderToggleIcon filled />
              {name}
            </CollapsibleTrigger>
            <CollapsibleContent>
              <ul className="ps-9">
                {files.map((file) => (
                  <li key={file} className="flex items-center gap-2 py-1.5">
                    <FileTypeIcon name={file} size="sm" />
                    {file}
                  </li>
                ))}
              </ul>
            </CollapsibleContent>
          </Collapsible>
        </li>
      ))}
    </ul>
  );
}
