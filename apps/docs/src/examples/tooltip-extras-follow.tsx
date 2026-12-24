import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "glowyx-ui";

const parts = [
  { label: "Photos", size: 48, className: "bg-chart-1" },
  { label: "Videos", size: 31, className: "bg-chart-2" },
  { label: "Documents", size: 12, className: "bg-chart-3" },
];

export default function TooltipExtrasFollow() {
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <TooltipProvider delay={0}>
        <div className="flex h-6 gap-0.5">
          {parts.map(({ label, size, className }) => (
            <Tooltip key={label} trackCursorAxis="x">
              <TooltipTrigger
                aria-label={`${label}, ${size} GB`}
                className={`rounded-sm forced-colors:border focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 ${className}`}
                style={{ flexGrow: size }}
              />
              <TooltipContent>
                {label}: {size} GB
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
      </TooltipProvider>
      <p className="text-muted-foreground text-sm">91 of 100 GB used, most of it by photos.</p>
    </div>
  );
}
