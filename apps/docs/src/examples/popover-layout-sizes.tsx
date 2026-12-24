import {
  Button,
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "glowyx-ui";

const sizes = [
  { size: "sm", name: "Small", text: "16rem wide, with less padding." },
  { size: "md", name: "Medium", text: "18rem wide. This is what you get without a size." },
  { size: "lg", name: "Large", text: "24rem wide, for two columns or a longer text." },
  { size: "auto", name: "Auto", text: "As wide as this." },
  { size: "trigger", name: "As wide as its trigger", text: "Follows the button when that grows." },
] as const;

export default function PopoverLayoutSizes() {
  return (
    <div className="flex w-full max-w-xl flex-wrap justify-center gap-3">
      {sizes.map(({ size, name, text }) => (
        <Popover key={size}>
          <PopoverTrigger
            render={
              <Button variant="outline" className={size === "trigger" ? "w-full" : undefined} />
            }
          >
            {name}
          </PopoverTrigger>
          <PopoverContent size={size}>
            <PopoverTitle>{name}</PopoverTitle>
            <PopoverDescription>{text}</PopoverDescription>
          </PopoverContent>
        </Popover>
      ))}
    </div>
  );
}
