import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  ThemeScope,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "glowyx-ui";

function Popups() {
  return (
    <>
      <Menu>
        <MenuTrigger>Menu</MenuTrigger>
        <MenuContent>
          <MenuItem>Rename</MenuItem>
        </MenuContent>
      </Menu>
      <Tooltip>
        <TooltipTrigger>Tooltip</TooltipTrigger>
        <TooltipContent variant="surface">A hint</TooltipContent>
      </Tooltip>
      <Dialog>
        <DialogTrigger>Dialog</DialogTrigger>
        <DialogContent>
          <DialogTitle>A question</DialogTitle>
        </DialogContent>
      </Dialog>
    </>
  );
}

export const Dark = () => (
  <ThemeScope mode="dark">
    <Popups />
  </ThemeScope>
);

export const PagePopups = () => (
  <ThemeScope mode="dark" popups="page">
    <Popups />
  </ThemeScope>
);

export const Nested = () => (
  <ThemeScope mode="dark" data-testid="outer">
    <ThemeScope mode="light" data-testid="inner">
      <Popups />
    </ThemeScope>
    <ThemeScope wireframe data-testid="wireframe" />
  </ThemeScope>
);

export const Inherit = () => <ThemeScope wireframe data-testid="part" />;
