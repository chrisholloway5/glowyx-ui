import {
  Button,
  ButtonGroup,
  ButtonGroupSeparator,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from "glowyx-ui";
import { ChevronDown } from "lucide-react";

export default function ButtonGroupWithMenu() {
  return (
    <ButtonGroup aria-label="Publish the article">
      <Button>Publish</Button>
      <ButtonGroupSeparator />
      <Menu>
        <MenuTrigger render={<Button size="icon" aria-label="More ways to publish" />}>
          <ChevronDown aria-hidden="true" />
        </MenuTrigger>
        <MenuContent align="end">
          <MenuItem>Publish tomorrow at 9:00</MenuItem>
          <MenuItem>Publish without an email</MenuItem>
          <MenuItem>Save as a draft</MenuItem>
        </MenuContent>
      </Menu>
    </ButtonGroup>
  );
}
