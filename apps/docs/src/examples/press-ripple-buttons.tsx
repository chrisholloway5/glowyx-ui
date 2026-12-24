import { Button, PressRipple } from "glowyx-ui";

const variants = ["default", "secondary", "outline", "ghost", "destructive"] as const;
const words = {
  default: "Save",
  secondary: "Duplicate",
  outline: "Share",
  ghost: "Cancel",
  destructive: "Delete",
};

export default function PressRippleButtons() {
  return (
    <div className="flex flex-wrap justify-center gap-3">
      {variants.map((variant) => (
        <Button key={variant} variant={variant}>
          {words[variant]}
          <PressRipple />
        </Button>
      ))}
    </div>
  );
}
