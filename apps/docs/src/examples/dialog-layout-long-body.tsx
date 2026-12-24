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
} from "glowyx-ui";

const rules = [
  {
    title: "Booking",
    text: "You can book a bench up to four weeks ahead, for one day at a time. A booking holds until ten in the morning. After that the bench goes to whoever is waiting.",
  },
  {
    title: "Tools",
    text: "Hand tools are on the wall and go back there in the evening. For the lathe and the band saw you need the half-day course first, also if you have used one elsewhere.",
  },
  {
    title: "Material",
    text: "Bring your own wood, or buy it from the rack by weight. Offcuts under 30 cm are free. Please don't bring wood with old paint on it: the dust can hold lead.",
  },
  {
    title: "Noise",
    text: "Machines run from eight to seven on weekdays and from ten to four on Saturdays. On Sundays the workshop is open for quiet work only.",
  },
  {
    title: "Cleaning",
    text: "Leave the bench as you would like to find it. The extraction runs for ten minutes after the last machine stops, so start sweeping while it is on.",
  },
  {
    title: "Accidents",
    text: "The first-aid box hangs beside the sink. Write every accident in the book next to it, also a small one, so that we can make the place safer.",
  },
  {
    title: "Leaving",
    text: "You can end your membership at the end of any month. Things left in a locker are kept for eight weeks after that.",
  },
];

export default function DialogLayoutLongBody() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>Read the workshop rules</DialogTrigger>
      <DialogContent scroll="body">
        <DialogHeader>
          <DialogTitle>Workshop rules</DialogTitle>
          <DialogDescription>Please read them before your first day.</DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-4 text-sm leading-relaxed">
          {rules.map(({ title, text }) => (
            <section key={title}>
              <h3 className="font-medium">{title}</h3>
              <p className="mt-1 text-muted-foreground">{text}</p>
            </section>
          ))}
        </DialogBody>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Not now</DialogClose>
          <DialogClose render={<Button />}>I agree</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
