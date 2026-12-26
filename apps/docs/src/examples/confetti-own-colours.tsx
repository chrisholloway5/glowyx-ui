"use client";

import { Button, fireConfetti } from "glowyx-ui";
import { useState } from "react";

const brand = ["#0f766e", "#f59e0b"];

export default function ConfettiOwnColours() {
  const [isFlying, setIsFlying] = useState(false);

  async function celebrate() {
    setIsFlying(true);
    await fireConfetti({ preset: "rain", duration: 3, colors: brand, shapes: ["paper", "dot"] });
    setIsFlying(false);
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <Button variant="outline" onClick={celebrate}>
        Ten years of us
      </Button>
      <p className="text-muted-foreground text-sm">
        {isFlying ? "It rains in teal and amber." : "All is swept up."}
      </p>
    </div>
  );
}
