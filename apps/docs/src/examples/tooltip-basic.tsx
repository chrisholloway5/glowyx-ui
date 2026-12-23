import { Button, Tooltip, TooltipContent, TooltipTrigger } from "glowyx-ui";
import { Plus } from "lucide-react";

export default function TooltipBasic() {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button size="icon" variant="outline" aria-label="Add item" />}>
        <Plus aria-hidden="true" />
      </TooltipTrigger>
      <TooltipContent>Add item</TooltipContent>
    </Tooltip>
  );
}
