"use client";

import { AnimatedIcon, Button, type IconPart } from "glowyx-ui";
import { useState } from "react";

const swing = [0, 14, -10, 6, -3, 0].map((angle) => ({
  rotate: `${angle}deg`,
  easing: "ease-in-out",
}));

const bell: IconPart[] = [
  {
    shape: "path",
    attrs: { d: "M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z" },
    fill: true,
    motion: { keyframes: swing, duration: 700, origin: [12, 3] },
  },
  {
    shape: "path",
    attrs: { d: "M10 20.5a2.2 2.2 0 0 0 4 0" },
    motion: { keyframes: swing, duration: 700, delay: 60, origin: [12, 3] },
  },
];

export default function AnimatedIconOnChange() {
  const [unread, setUnread] = useState(2);
  return (
    <div className="flex flex-wrap items-center gap-4">
      <p role="status" className="flex items-center gap-2 text-sm">
        <AnimatedIcon parts={bell} trigger="none" playKey={unread} />
        {unread} unread messages
      </p>
      <Button variant="outline" size="sm" onClick={() => setUnread(unread + 1)}>
        Receive one more
      </Button>
    </div>
  );
}
