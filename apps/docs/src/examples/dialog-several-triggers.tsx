"use client";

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
} from "glowyx-ui";

interface Member {
  name: string;
  role: string;
}

const members: Member[] = [
  { name: "Ada Lovelace", role: "Can edit and publish." },
  { name: "Grace Hopper", role: "Can edit." },
  { name: "Mary Shelley", role: "Can read and comment." },
];

export default function DialogSeveralTriggers() {
  return (
    <Dialog<Member>>
      {({ payload: member }) => (
        <>
          <div className="flex flex-wrap gap-2">
            {members.map((each) => (
              <DialogTrigger key={each.name} payload={each} render={<Button variant="outline" />}>
                {each.name}
              </DialogTrigger>
            ))}
          </div>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{member?.name}</DialogTitle>
              <DialogDescription>{member?.role}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button />}>Done</DialogClose>
            </DialogFooter>
          </DialogContent>
        </>
      )}
    </Dialog>
  );
}
