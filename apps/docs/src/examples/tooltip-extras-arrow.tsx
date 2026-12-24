import { Button, Tooltip, TooltipArrow, TooltipContent, TooltipTrigger } from "glowyx-ui";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";

const moves = [
  { side: "top", label: "Move up", Icon: ArrowUp },
  { side: "left", label: "Move left", Icon: ArrowLeft },
  { side: "right", label: "Move right", Icon: ArrowRight },
  { side: "bottom", label: "Move down", Icon: ArrowDown },
] as const;

export default function TooltipExtrasArrow() {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {moves.map(({ side, label, Icon }) => (
        <Tooltip key={side}>
          <TooltipTrigger render={<Button size="icon" variant="outline" aria-label={label} />}>
            <Icon aria-hidden="true" />
          </TooltipTrigger>
          <TooltipContent side={side}>
            {label}
            <TooltipArrow />
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}
