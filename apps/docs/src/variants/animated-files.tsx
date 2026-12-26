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
import type { CombinationOf } from "../content/item.ts";
import type animatedFiles from "../content/items/animated-files.ts";

const icons = {
  file: AnimatedFileIcon,
  "file-text": AnimatedFileTextIcon,
  "file-plus": AnimatedFilePlusIcon,
  "file-check": AnimatedFileCheckIcon,
  folder: AnimatedFolderIcon,
  "folder-plus": AnimatedFolderPlusIcon,
  archive: AnimatedArchiveIcon,
  clipboard: AnimatedClipboardIcon,
  attachment: AnimatedAttachmentIcon,
  printer: AnimatedPrinterIcon,
};

export default function AnimatedFilesVariant({
  icon,
  ...props
}: CombinationOf<typeof animatedFiles>) {
  const Icon = icons[icon];
  return <Icon {...props} />;
}
