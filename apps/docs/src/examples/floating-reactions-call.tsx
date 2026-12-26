"use client";

import { Button, CallGrid, type FloatingReaction, FloatingReactions } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const people = [
  { id: "mira", name: "Mira Halvorsen", self: true, cameraOff: true },
  { id: "tomas", name: "Tomás Rivera", speaking: true, cameraOff: true },
  { id: "yuki", name: "Yuki Tanabe", muted: true, cameraOff: true },
  { id: "amara", name: "Amara Diallo", muted: true, cameraOff: true },
];

/** What your socket would bring, each with an id of its own. */
const answers = [
  { reaction: "👏", name: "Yuki" },
  { reaction: "❤️", name: "Amara" },
  { reaction: "👏", name: "Tomás" },
  { reaction: "🎉", name: "Yuki" },
];

export default function FloatingReactionsCall() {
  const [latest, setLatest] = useState<FloatingReaction | null>(null);
  const socket = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => socket.current.forEach(clearTimeout), []);

  function finish() {
    socket.current = answers.map((answer, i) =>
      setTimeout(() => setLatest({ ...answer, id: crypto.randomUUID() }), 200 + i * 450),
    );
  }

  return (
    <div className="grid w-full max-w-xl justify-items-center gap-3">
      <div className="relative w-full">
        <CallGrid people={people} />
        {/* Dark, as the tiles are in both modes. */}
        <FloatingReactions latest={latest} names from="center" lane={240} className="dark" />
      </div>
      <Button variant="outline" onClick={finish}>
        Finish the talk
      </Button>
    </div>
  );
}
