import { AnimatedArchiveIcon, AnimatedFilePlusIcon, AnimatedPrinterIcon, Button } from "glowyx-ui";

export default function AnimatedFilesButtons() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button>
        <AnimatedFilePlusIcon />
        New invoice
      </Button>
      <Button variant="outline">
        <AnimatedPrinterIcon look="duotone" />
        Print
      </Button>
      <Button variant="ghost">
        <AnimatedArchiveIcon look="duotone" />
        Archive
      </Button>
    </div>
  );
}
