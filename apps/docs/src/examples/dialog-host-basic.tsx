"use client";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogHost,
  DialogTitle,
  Field,
  FieldLabel,
  type HostedDialogProps,
  Input,
  openDialog,
} from "glowyx-ui";
import { useState } from "react";

function RenameMember({ name, close, ...dialog }: HostedDialogProps<string> & { name: string }) {
  return (
    <Dialog {...dialog}>
      <DialogContent>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            close(String(new FormData(event.currentTarget).get("name")));
          }}
        >
          <DialogHeader>
            <DialogTitle>Rename member</DialogTitle>
          </DialogHeader>
          <Field name="name">
            <FieldLabel>Name</FieldLabel>
            <Input required defaultValue={name} />
          </Field>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button type="submit">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RemoveMember({ name, close, ...dialog }: HostedDialogProps<boolean> & { name: string }) {
  return (
    <AlertDialog {...dialog}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove {name}?</AlertDialogTitle>
          <AlertDialogDescription>They lose access to every project.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="outline" />}>Cancel</AlertDialogClose>
          <Button variant="destructive" onClick={() => close(true)}>
            Remove
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

interface Member {
  id: number;
  name: string;
}

const team: Member[] = [
  { id: 1, name: "Ada Lovelace" },
  { id: 2, name: "Grace Hopper" },
  { id: 3, name: "Mary Shelley" },
];

export default function DialogHostBasic() {
  const [members, setMembers] = useState(team);

  async function rename({ id, name }: Member) {
    const answer = await openDialog<string>((dialog) => <RenameMember {...dialog} name={name} />);
    if (!answer) return;
    setMembers((all) => all.map((each) => (each.id === id ? { id, name: answer } : each)));
  }

  async function remove({ id, name }: Member) {
    const sure = await openDialog<boolean>((dialog) => <RemoveMember {...dialog} name={name} />);
    if (sure) setMembers((all) => all.filter((each) => each.id !== id));
  }

  return (
    <div className="w-full max-w-md">
      <ul className="divide-y divide-border">
        {members.map((member) => (
          <li key={member.id} className="flex flex-wrap items-center justify-end gap-2 py-3">
            <span className="wrap-anywhere me-auto text-sm">{member.name}</span>
            <span className="flex gap-1">
              <Button
                size="sm"
                variant="outline"
                aria-label={`Rename ${member.name}`}
                onClick={() => rename(member)}
              >
                Rename
              </Button>
              <Button
                size="sm"
                variant="ghost"
                aria-label={`Remove ${member.name}`}
                onClick={() => remove(member)}
              >
                Remove
              </Button>
            </span>
          </li>
        ))}
      </ul>
      {/* In your app: once, near the root. */}
      <DialogHost />
    </div>
  );
}
