import { SpeedDial, SpeedDialContent, SpeedDialItem, SpeedDialTrigger } from "glowyx-ui";
import { CopyIcon, MailIcon, PrinterIcon, Share2Icon } from "lucide-react";

const dials = [
  { position: "top-start", direction: "end", name: "Share, to the end" },
  { position: "top-end", direction: "down", name: "Share, down" },
  { position: "bottom-start", direction: "up", name: "Share, up" },
  { position: "bottom-end", direction: "start", name: "Share, to the start" },
] as const;

export default function SpeedDialDirections() {
  return (
    <div className="relative h-80 w-full max-w-md rounded-lg border border-border">
      {dials.map(({ position, direction, name }) => (
        <SpeedDial key={position}>
          <SpeedDialTrigger
            strategy="absolute"
            variant="surface"
            position={position}
            icon={<Share2Icon />}
            aria-label={name}
          />
          <SpeedDialContent direction={direction} labels="tooltip">
            <SpeedDialItem icon={<CopyIcon />}>Copy link</SpeedDialItem>
            <SpeedDialItem icon={<MailIcon />}>Email</SpeedDialItem>
            <SpeedDialItem icon={<PrinterIcon />}>Print</SpeedDialItem>
          </SpeedDialContent>
        </SpeedDial>
      ))}
    </div>
  );
}
