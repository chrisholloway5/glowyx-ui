import {
  Button,
  Tooltip,
  TooltipArrow,
  TooltipContent,
  TooltipTitle,
  TooltipTrigger,
} from "glowyx-ui";

export default function TooltipExtrasTwoLines() {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button variant="outline" />}>Private link</TooltipTrigger>
      <TooltipContent variant="surface" size="md" className="max-w-64">
        <TooltipTitle>Only for your team</TooltipTitle>
        <span className="text-muted-foreground">People outside it are asked to sign in.</span>
        <TooltipArrow />
      </TooltipContent>
    </Tooltip>
  );
}
