"use client";

import { Button, FloatingReactions, type FloatingReactionsActions } from "glowyx-ui";
import { FlameIcon, LeafIcon, StarIcon } from "lucide-react";
import { useRef } from "react";

const icons = [
  { label: "Star", icon: <StarIcon className="fill-current text-warning" /> },
  { label: "Leaf", icon: <LeafIcon className="text-success" /> },
  { label: "Flame", icon: <FlameIcon className="fill-current text-destructive" /> },
];

export default function FloatingReactionsOwnIcons() {
  const floating = useRef<FloatingReactionsActions>(null);

  return (
    <div className="relative flex h-64 w-full max-w-md items-end justify-center gap-2 rounded-xl border border-border p-4">
      <FloatingReactions actionsRef={floating} size="lg" duration={3} />
      {icons.map(({ label, icon }) => (
        <Button
          key={label}
          variant="secondary"
          size="sm"
          onClick={({ currentTarget }) =>
            // The label is what a screen reader is told.
            floating.current?.send(icon, { label, from: currentTarget })
          }
        >
          {label}
        </Button>
      ))}
    </div>
  );
}
