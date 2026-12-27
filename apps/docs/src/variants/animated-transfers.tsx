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
import type { CombinationOf } from "../content/item.ts";
import type animatedTransfers from "../content/items/animated-transfers.ts";

const icons = {
  download: AnimatedDownloadIcon,
  upload: AnimatedUploadIcon,
  "cloud-download": AnimatedCloudDownloadIcon,
  "cloud-upload": AnimatedCloudUploadIcon,
  send: AnimatedSendIcon,
  share: AnimatedShareIcon,
  import: AnimatedImportIcon,
  export: AnimatedExportIcon,
  refresh: AnimatedRefreshIcon,
  sync: AnimatedSyncIcon,
  undo: AnimatedUndoIcon,
  redo: AnimatedRedoIcon,
};

export default function AnimatedTransfersVariant({
  icon,
  ...props
}: CombinationOf<typeof animatedTransfers>) {
  const Icon = icons[icon];
  return <Icon {...props} />;
}
