import { IconButton, Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "glowyx-ui";
import { Ellipsis } from "lucide-react";

export default function IconButtonMenu() {
  return (
    <div className="flex w-full max-w-sm items-center justify-between gap-3 rounded-lg border border-border bg-card py-2 ps-4 pe-2 text-card-foreground">
      <span className="wrap-anywhere min-w-0">Lease for Hill Street 4</span>
      <Menu>
        <MenuTrigger render={<IconButton label="More" size="sm" />}>
          <Ellipsis />
        </MenuTrigger>
        <MenuContent align="end">
          <MenuItem>Rename</MenuItem>
          <MenuItem>Move to a folder</MenuItem>
          <MenuSeparator />
          <MenuItem variant="destructive">Delete</MenuItem>
        </MenuContent>
      </Menu>
    </div>
  );
}
