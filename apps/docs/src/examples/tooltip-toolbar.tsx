import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "glowyx-ui";
import { Bold, Italic, Underline } from "lucide-react";

const actions = [
  { label: "Bold", Icon: Bold },
  { label: "Italic", Icon: Italic },
  { label: "Underline", Icon: Underline },
];

export default function TooltipToolbar() {
  return (
    <TooltipProvider>
      <div className="flex gap-1">
        {actions.map(({ label, Icon }) => (
          <Tooltip key={label}>
            <TooltipTrigger render={<Button size="icon" variant="outline" aria-label={label} />}>
              <Icon aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}
