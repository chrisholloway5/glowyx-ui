import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type dialogLayout from "../content/items/dialog-layout.ts";

const steps = Array.from({ length: 14 }, (_, index) => `Step ${index + 1}`);

/** The trigger, named after its dialog: those of a whole table can't be open at once. */
export default function DialogLayoutVariant({
  size,
  scroll,
  position,
  divided,
}: CombinationOf<typeof dialogLayout>) {
  const words = [size, `${scroll} scrolls`, position === "top" && "top", divided && "divided"];
  const name = words.filter(Boolean).join(", ");
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>{name}</DialogTrigger>
      <DialogContent size={size} scroll={scroll} position={position}>
        <DialogHeader divided={divided}>
          <DialogTitle>{name}</DialogTitle>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-4 text-sm">
          {steps.map((step) => (
            <p key={step}>{step}</p>
          ))}
        </DialogBody>
        <DialogFooter divided={divided}>
          <DialogClose render={<Button />}>Done</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
