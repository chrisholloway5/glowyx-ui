import {
  Button,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipShortcut,
  TooltipTrigger,
} from "glowyx-ui";
import { Bold, Italic, Link } from "lucide-react";

const actions = [
  { label: "Bold", shown: "Ctrl B", keys: "Control+B", Icon: Bold },
  { label: "Italic", shown: "Ctrl I", keys: "Control+I", Icon: Italic },
  { label: "Add a link", shown: "Ctrl K", keys: "Control+K", Icon: Link },
];

export default function TooltipExtrasShortcut() {
  return (
    <TooltipProvider>
      <div className="flex gap-1">
        {actions.map(({ label, shown, keys, Icon }) => (
          <Tooltip key={label}>
            <TooltipTrigger
              render={
                <Button size="icon" variant="ghost" aria-label={label} aria-keyshortcuts={keys} />
              }
            >
              <Icon aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent>
              {label}
              <TooltipShortcut>{shown}</TooltipShortcut>
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}
