"use client";

import {
  ActionSheet,
  ActionSheetCancel,
  ActionSheetContent,
  ActionSheetHeader,
  ActionSheetItem,
  ActionSheetLinkItem,
  ActionSheetSeparator,
  ActionSheetTrigger,
  FileItem,
  FileTypeIcon,
  IconButton,
  useCopy,
} from "glowyx-ui";
import { Ellipsis, FolderInput, History, Link2, Trash2 } from "lucide-react";

const name = "Costs for the new kitchen, second draft.xlsx";

export default function ActionSheetHeaderExample() {
  const { copy, copied } = useCopy();
  return (
    <div className="w-full max-w-sm">
      <FileItem
        name={name}
        bytes={86_400}
        detail="Changed yesterday"
        actions={
          <ActionSheet>
            <ActionSheetTrigger render={<IconButton label="More" size="sm" />}>
              <Ellipsis />
            </ActionSheetTrigger>
            <ActionSheetContent align="end">
              <ActionSheetHeader
                icon={<FileTypeIcon name={name} />}
                description="86 kB, changed yesterday"
              >
                {name}
              </ActionSheetHeader>
              <ActionSheetLinkItem icon={<History />} href="#versions">
                Earlier versions
              </ActionSheetLinkItem>
              <ActionSheetItem
                icon={<Link2 />}
                description="It opens for everybody in your household."
                onClick={(event) =>
                  copy("https://example.com/files/kitchen", { near: event.currentTarget })
                }
              >
                Copy link
              </ActionSheetItem>
              <ActionSheetItem
                icon={<FolderInput />}
                description="Only Mina can, whose file it is."
                disabled
              >
                Move
              </ActionSheetItem>
              <ActionSheetSeparator />
              <ActionSheetItem icon={<Trash2 />} variant="destructive">
                Delete
              </ActionSheetItem>
              <ActionSheetCancel />
            </ActionSheetContent>
          </ActionSheet>
        }
      />
      <p role="status" className="mt-2 min-h-5 text-muted-foreground text-sm">
        {copied && "The link is copied."}
      </p>
    </div>
  );
}
