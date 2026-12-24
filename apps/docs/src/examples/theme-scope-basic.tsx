import { Button, Menu, MenuContent, MenuItem, MenuTrigger, Progress, ThemeScope } from "glowyx-ui";
import { Ellipsis, Play } from "lucide-react";

export default function ThemeScopeBasic() {
  return (
    <ThemeScope
      mode="dark"
      className="flex w-full max-w-sm flex-col gap-4 rounded-xl border border-border p-5"
    >
      <div className="flex items-center gap-3">
        <Button size="icon" aria-label="Play">
          <Play aria-hidden="true" />
        </Button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-sm">Harbour at six</p>
          <p className="truncate text-muted-foreground text-sm">Field recordings, part 3</p>
        </div>
        <Menu>
          <MenuTrigger render={<Button variant="ghost" size="icon" aria-label="More" />}>
            <Ellipsis aria-hidden="true" />
          </MenuTrigger>
          <MenuContent align="end">
            <MenuItem>Add to a list</MenuItem>
            <MenuItem>Copy the link</MenuItem>
          </MenuContent>
        </Menu>
      </div>
      <Progress value={38} aria-label="Played" />
    </ThemeScope>
  );
}
