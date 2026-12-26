"use client";

import {
  Avatar,
  AvatarFallback,
  Button,
  FloatingWindow,
  FloatingWindowContent,
  FloatingWindowControls,
  FloatingWindowHeader,
  FloatingWindowTitle,
  FloatingWindowTrigger,
} from "glowyx-ui";
import { useState } from "react";

const people = [
  ["Ana Silva", "AS"],
  ["Ben Okafor", "BO"],
] as const;

export default function FloatingWindowCall() {
  const [open, setOpen] = useState(false);
  return (
    <FloatingWindow
      open={open}
      onOpenChange={setOpen}
      initialPlacement="bottom-left"
      defaultSize={{ width: 340, height: 250 }}
    >
      <FloatingWindowTrigger render={<Button />}>Join the call</FloatingWindowTrigger>
      <FloatingWindowContent>
        <FloatingWindowHeader>
          <FloatingWindowTitle>Weekly call</FloatingWindowTitle>
          <FloatingWindowControls actions={["move", "minimize", "maximize"]} />
        </FloatingWindowHeader>
        <div className="grid min-h-0 flex-1 grid-cols-2 gap-2 p-2">
          {people.map(([name, letters]) => (
            <div
              key={name}
              className="grid place-content-center justify-items-center gap-2 rounded-lg bg-muted"
            >
              <Avatar>
                <AvatarFallback>{letters}</AvatarFallback>
              </Avatar>
              <span className="text-xs">{name}</span>
            </div>
          ))}
        </div>
        <div className="flex shrink-0 justify-center p-2 pt-0">
          <Button size="sm" variant="destructive" onClick={() => setOpen(false)}>
            Leave
          </Button>
        </div>
      </FloatingWindowContent>
    </FloatingWindow>
  );
}
