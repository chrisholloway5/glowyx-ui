import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Textarea,
} from "glowyx-ui";

const draft = `The harvest was three weeks late this year, and better for it.

We picked the last row on a Tuesday, in fog, with the lamps on. The pears were small and very sweet. Most of them went to the press the same evening.

The first bottles are ready in March. If you would like to taste before that, come by on a Saturday: the door is open from ten.`;

export default function DialogLayoutFull() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>Write the newsletter</DialogTrigger>
      <DialogContent size="full" scroll="body">
        <DialogHeader divided>
          <DialogTitle>Autumn letter</DialogTitle>
          <DialogDescription>Goes out on Friday at nine.</DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col">
          <Textarea
            aria-label="Text of the letter"
            defaultValue={draft}
            className="mx-auto my-4 min-h-64 w-full max-w-2xl flex-1 resize-none leading-relaxed"
          />
        </DialogBody>
        <DialogFooter divided>
          <DialogClose render={<Button variant="outline" />}>Keep as a draft</DialogClose>
          <DialogClose render={<Button />}>Schedule</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
