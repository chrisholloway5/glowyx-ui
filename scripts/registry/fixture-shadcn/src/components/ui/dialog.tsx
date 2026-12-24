// Stands in for shadcn's dialog: the same exports, and none of the ones ours adds.
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import type { ComponentProps } from "react";

const Dialog = BaseDialog.Root;
const DialogTrigger = BaseDialog.Trigger;
const DialogPortal = BaseDialog.Portal;
const DialogClose = BaseDialog.Close;
const DialogOverlay = BaseDialog.Backdrop;
const DialogTitle = BaseDialog.Title;
const DialogDescription = BaseDialog.Description;

function DialogContent(props: BaseDialog.Popup.Props) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <BaseDialog.Popup {...props} />
    </DialogPortal>
  );
}

function DialogHeader(props: ComponentProps<"div">) {
  return <div {...props} />;
}

function DialogFooter(props: ComponentProps<"div">) {
  return <div {...props} />;
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
