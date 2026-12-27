import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../components/ui/alert-dialog.js";
import { Button } from "../components/ui/button.js";

export interface SettingsLeaveProps {
  open: boolean;
  words: { leaveTitle: string; leaveText: string; stay: string; leave: string };
  onStay: () => void;
  onLeave: () => void;
}

/**
 * What a SettingsForm asks before somebody leaves with changes. It weighs more than the form, so the form
 * fetches it with the first change. Only client components import it, so it has no "use client" of its own.
 */
export function SettingsLeave({ open, words, onStay, onLeave }: SettingsLeaveProps) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && onStay()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{words.leaveTitle}</AlertDialogTitle>
          <AlertDialogDescription>{words.leaveText}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="outline" />}>{words.stay}</AlertDialogClose>
          <Button variant="destructive" onClick={onLeave}>
            {words.leave}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
