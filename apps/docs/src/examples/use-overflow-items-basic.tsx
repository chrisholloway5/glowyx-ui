"use client";

import {
  Button,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Slider,
  SliderLabel,
  useOverflowItems,
} from "glowyx-ui";
import { EllipsisIcon } from "lucide-react";
import { useState } from "react";

const actions = ["Reply", "Forward", "Archive", "Move", "Print", "Delete"];

export default function UseOverflowItemsBasic() {
  const [width, setWidth] = useState(60);
  const { ref, itemRef, moreRef, hidden } = useOverflowItems({ count: actions.length });
  return (
    <div className="flex w-full max-w-xl flex-col gap-6">
      {/* The padding leaves room for the focus ring, which the clipped edge would cut. */}
      <div
        ref={ref}
        className="flex gap-2 overflow-clip rounded-lg border border-border p-2"
        style={{ width: `${width}%` }}
      >
        {actions.map((action, index) => (
          <Button key={action} ref={itemRef(index)} variant="outline" size="sm">
            {action}
          </Button>
        ))}
        {hidden.size > 0 && (
          <Menu>
            <MenuTrigger
              ref={moreRef}
              render={<Button variant="ghost" size="icon-sm" aria-label="More actions" />}
            >
              <EllipsisIcon aria-hidden="true" />
            </MenuTrigger>
            <MenuContent align="end">
              {[...hidden].map((index) => (
                <MenuItem key={actions[index]}>{actions[index]}</MenuItem>
              ))}
            </MenuContent>
          </Menu>
        )}
      </div>
      <Slider value={width} onValueChange={setWidth} min={25} max={100} className="max-w-xs">
        <SliderLabel>Width of the row</SliderLabel>
      </Slider>
    </div>
  );
}
