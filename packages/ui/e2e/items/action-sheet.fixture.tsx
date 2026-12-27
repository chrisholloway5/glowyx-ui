import {
  ActionSheet,
  ActionSheetCancel,
  ActionSheetCheckboxItem,
  ActionSheetContent,
  ActionSheetGroupLabel,
  ActionSheetHeader,
  ActionSheetItem,
  ActionSheetLinkItem,
  type ActionSheetProps,
  ActionSheetRadioGroup,
  ActionSheetRadioItem,
  ActionSheetSeparator,
  ActionSheetTrigger,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Input,
} from "glowyx-ui";
import { type ReactNode, useState } from "react";

const Page = ({ children }: { children: ReactNode }) => (
  <main data-glowyx-action-sheet="" style={{ padding: 16, minHeight: 2000 }}>
    {children}
  </main>
);

function Actions(props: ActionSheetProps) {
  const [done, setDone] = useState<string[]>([]);
  const add = (what: string) => () => setDone((all) => [...all, what]);
  return (
    <Page>
      <ActionSheet {...props}>
        <ActionSheetTrigger render={<Button />}>More</ActionSheetTrigger>
        <ActionSheetContent align="start">
          <ActionSheetHeader description="PDF, 2.4 MB">Report.pdf</ActionSheetHeader>
          <ActionSheetItem onClick={add("rename")}>Rename</ActionSheetItem>
          <ActionSheetItem disabled description="Only the owner can." onClick={add("move")}>
            Move
          </ActionSheetItem>
          <ActionSheetLinkItem href="#versions">Versions</ActionSheetLinkItem>
          <ActionSheetSeparator />
          <ActionSheetCheckboxItem onCheckedChange={(next) => add(`pinned ${next}`)()}>
            Pinned
          </ActionSheetCheckboxItem>
          <ActionSheetRadioGroup defaultValue="name" onValueChange={(next) => add(`${next}`)()}>
            <ActionSheetGroupLabel>Sort by</ActionSheetGroupLabel>
            <ActionSheetRadioItem value="name">Name</ActionSheetRadioItem>
            <ActionSheetRadioItem value="date">Date</ActionSheetRadioItem>
          </ActionSheetRadioGroup>
          <ActionSheetCancel />
        </ActionSheetContent>
      </ActionSheet>
      <output>{done.join(", ")}</output>
    </Page>
  );
}

export const Closed = () => <Actions />;
export const Open = () => <Actions defaultOpen />;

/** More than fits on a screen, about something with a long name. */
export const Long = () => (
  <Page>
    <ActionSheet>
      <ActionSheetTrigger render={<Button />}>More</ActionSheetTrigger>
      <ActionSheetContent>
        <ActionSheetHeader description="Changed yesterday">
          Costs_for_the_new_kitchen_and_everything_that_belongs_to_it_second_draft.xlsx
        </ActionSheetHeader>
        {Array.from({ length: 30 }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: they never change
          <ActionSheetItem key={i} description="What the second line of this one says">
            {`Folder ${i + 1}`}
          </ActionSheetItem>
        ))}
        <ActionSheetCancel />
      </ActionSheetContent>
    </ActionSheet>
  </Page>
);

/** Two items that open the same dialog: one waits until the sheet has gone. */
export function Dialogs() {
  const [isRenaming, setRenaming] = useState(false);
  return (
    <Page>
      <ActionSheet>
        <ActionSheetTrigger render={<Button />}>More</ActionSheetTrigger>
        <ActionSheetContent>
          <ActionSheetItem opensDialog onClick={() => setRenaming(true)}>
            Rename
          </ActionSheetItem>
          <ActionSheetItem onClick={() => setRenaming(true)}>Rename at once</ActionSheetItem>
          <ActionSheetCancel />
        </ActionSheetContent>
      </ActionSheet>
      <Dialog open={isRenaming} onOpenChange={setRenaming}>
        <DialogContent>
          <DialogTitle>Rename the file</DialogTitle>
          <Input aria-label="Name" />
        </DialogContent>
      </Dialog>
    </Page>
  );
}
