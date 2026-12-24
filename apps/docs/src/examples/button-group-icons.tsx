import {
  Button,
  ButtonGroup,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "glowyx-ui";
import {
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignHorizontalJustifyStart,
} from "lucide-react";

const actions = [
  { label: "Align left", Icon: AlignHorizontalJustifyStart },
  { label: "Align centre", Icon: AlignHorizontalJustifyCenter },
  { label: "Align right", Icon: AlignHorizontalJustifyEnd },
];

export default function ButtonGroupIcons() {
  return (
    <TooltipProvider>
      <ButtonGroup aria-label="Align the selected shapes">
        {actions.map(({ label, Icon }) => (
          <Tooltip key={label}>
            <TooltipTrigger render={<Button variant="outline" size="icon" aria-label={label} />}>
              <Icon aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
          </Tooltip>
        ))}
      </ButtonGroup>
    </TooltipProvider>
  );
}
