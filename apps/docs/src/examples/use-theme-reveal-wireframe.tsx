"use client";

import { Button, useThemeReveal } from "glowyx-ui";
import { SquareDashedIcon } from "lucide-react";

export default function UseThemeRevealWireframe() {
  const reveal = useThemeReveal({ shape: "wipe", duration: 300 });
  return (
    <Button
      variant="outline"
      onClick={() => reveal(() => document.documentElement.classList.toggle("wireframe"))}
    >
      <SquareDashedIcon aria-hidden />
      Wireframe on or off
    </Button>
  );
}
