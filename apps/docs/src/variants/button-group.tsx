import {
  Button,
  ButtonGroup,
  ButtonGroupSeparator,
  Input,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from "glowyx-ui";
import { ChevronDown, Copy, Pencil, Share2 } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type buttonGroup from "../content/items/button-group.ts";

const iconSize = { sm: "icon-sm", md: "icon", lg: "icon-lg" } as const;

export default function ButtonGroupVariant({
  orientation,
  size,
  variant,
  attached,
  content,
}: CombinationOf<typeof buttonGroup>) {
  const line = (variant === "default" || variant === "secondary") && <ButtonGroupSeparator />;
  const square = { variant, size: iconSize[size] };
  return (
    <ButtonGroup orientation={orientation} attached={attached} aria-label="Page">
      {content === "input" && (
        <>
          <Input size={size} aria-label="Link" defaultValue="glowyx.example/start" readOnly />
          <Button variant={variant} size={size}>
            Copy
          </Button>
        </>
      )}
      {content === "text" && (
        <>
          <Button variant={variant} size={size}>
            Edit
          </Button>
          {line}
          <Button variant={variant} size={size}>
            Share
          </Button>
          {line}
          <Button variant={variant} size={size}>
            Copy
          </Button>
        </>
      )}
      {content === "icons" && (
        <>
          <Button {...square} aria-label="Edit">
            <Pencil aria-hidden="true" />
          </Button>
          {line}
          <Button {...square} aria-label="Share">
            <Share2 aria-hidden="true" />
          </Button>
          {line}
          <Button {...square} aria-label="Copy">
            <Copy aria-hidden="true" />
          </Button>
        </>
      )}
      {content === "menu" && (
        <>
          <Button variant={variant} size={size}>
            Share
          </Button>
          {line}
          <Menu>
            <MenuTrigger render={<Button {...square} aria-label="More ways to share" />}>
              <ChevronDown aria-hidden="true" />
            </MenuTrigger>
            <MenuContent align="end">
              <MenuItem>Copy the link</MenuItem>
              <MenuItem>Send by email</MenuItem>
            </MenuContent>
          </Menu>
        </>
      )}
    </ButtonGroup>
  );
}
