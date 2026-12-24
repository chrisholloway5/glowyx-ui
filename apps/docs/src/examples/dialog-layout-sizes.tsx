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

const sizes = [
  { size: "sm", label: "Small", use: "A short question, or one field." },
  { size: "md", label: "Medium", use: "A short form. This is the size without the prop." },
  { size: "lg", label: "Large", use: "A form in two columns, or a table with few columns." },
  { size: "xl", label: "Extra large", use: "A list beside the details of what is chosen in it." },
  { size: "full", label: "Full", use: "An editor that needs the whole window." },
] as const;

export default function DialogLayoutSizes() {
  return (
    <div className="flex flex-wrap gap-2">
      {sizes.map(({ size, label, use }) => (
        <Dialog key={size}>
          <DialogTrigger render={<Button variant="outline" />}>{label}</DialogTrigger>
          <DialogContent size={size}>
            <DialogHeader>
              <DialogTitle>{label}</DialogTitle>
              <DialogDescription>{use}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button />}>Got it</DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ))}
    </div>
  );
}
