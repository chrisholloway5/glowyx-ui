import { Button, PressRipple } from "glowyx-ui";
import { Pause, SkipBack, SkipForward } from "lucide-react";

const controls = [
  { name: "Previous song", icon: SkipBack, variant: "ghost" },
  { name: "Pause", icon: Pause, variant: "default" },
  { name: "Next song", icon: SkipForward, variant: "ghost" },
] as const;

export default function PressRippleIconButton() {
  return (
    <div className="flex items-center gap-2">
      {controls.map(({ name, icon: Icon, variant }) => (
        <Button key={name} variant={variant} size="icon-lg" aria-label={name}>
          <Icon aria-hidden="true" className="rtl:-scale-x-100" />
          <PressRipple origin="center" />
        </Button>
      ))}
    </div>
  );
}
