import {
  Button,
  Popover,
  PopoverArrow,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "glowyx-ui";

const sides = ["top", "right", "bottom", "left"] as const;

export default function PopoverLayoutArrow() {
  return (
    <div className="flex flex-wrap justify-center gap-3">
      {sides.map((side) => (
        <Popover key={side}>
          <PopoverTrigger render={<Button variant="outline" className="capitalize" />}>
            {side}
          </PopoverTrigger>
          <PopoverContent side={side} size="sm">
            <PopoverTitle>Shared with your team</PopoverTitle>
            <PopoverDescription>Everybody in Marketing can read and comment.</PopoverDescription>
            <PopoverArrow />
          </PopoverContent>
        </Popover>
      ))}
    </div>
  );
}
