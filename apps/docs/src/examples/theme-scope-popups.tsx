import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  ThemeScope,
} from "glowyx-ui";

function DeleteRecording() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>Delete</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete this recording?</DialogTitle>
          <DialogDescription>It can't be brought back.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Keep it</DialogClose>
          <DialogClose render={<Button variant="destructive" />}>Delete</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function ThemeScopePopups() {
  return (
    <div className="grid w-full max-w-lg gap-4 sm:grid-cols-2">
      <ThemeScope
        mode="dark"
        className="flex flex-col items-start gap-3 rounded-lg border border-border p-5"
      >
        <p className="text-sm">The dialog is dark, like this part.</p>
        <DeleteRecording />
      </ThemeScope>
      <ThemeScope
        mode="dark"
        popups="page"
        className="flex flex-col items-start gap-3 rounded-lg border border-border p-5"
      >
        <p className="text-sm">The dialog looks like the page.</p>
        <DeleteRecording />
      </ThemeScope>
    </div>
  );
}
