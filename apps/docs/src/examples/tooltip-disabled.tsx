import { Button, Tooltip, TooltipContent, TooltipTrigger } from "glowyx-ui";

export default function TooltipDisabled() {
  return (
    <div className="flex flex-col items-center gap-3">
      <Tooltip>
        <TooltipTrigger
          render={<Button disabled focusableWhenDisabled aria-describedby="publish-reason" />}
        >
          Publish
        </TooltipTrigger>
        <TooltipContent>Add a title first</TooltipContent>
      </Tooltip>
      <p id="publish-reason" className="text-center text-muted-foreground text-sm">
        A post needs a title before you can publish it.
      </p>
    </div>
  );
}
