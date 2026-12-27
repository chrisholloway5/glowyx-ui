import { CheckIcon } from "lucide-react";
import { Button } from "../components/ui/button.js";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "../components/ui/menu.js";

export interface StagePathMenuProps {
  /** What the button says, such as "5 stages". */
  title: string;
  stages: readonly { id: string; label: string }[];
  /** The id of the stage it is in. */
  shown: string;
  blocked: (index: number) => boolean;
  /** `detail` counts the presses: the second of a double press moves nothing. */
  onPick: (index: number, detail: number) => void;
}

/** All stages of a Stage Path in a menu, for where there is little room. */
export function StagePathMenu({ title, stages, shown, blocked, onPick }: StagePathMenuProps) {
  return (
    <div data-slot="stage-path-all" className="@xl:hidden">
      <Menu>
        <MenuTrigger
          render={
            <Button variant="outline" size="sm" suppressHydrationWarning>
              {title}
            </Button>
          }
        />
        <MenuContent>
          {stages.map((stage, at) => (
            <MenuItem
              key={stage.id}
              disabled={blocked(at)}
              onClick={(event) => onPick(at, event.detail)}
            >
              {stage.id === shown && <CheckIcon aria-hidden="true" />}
              <bdi>{stage.label}</bdi>
            </MenuItem>
          ))}
        </MenuContent>
      </Menu>
    </div>
  );
}
