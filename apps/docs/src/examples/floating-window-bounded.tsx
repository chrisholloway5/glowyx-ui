"use client";

import {
  Button,
  FloatingWindow,
  FloatingWindowBody,
  FloatingWindowContent,
  FloatingWindowControls,
  FloatingWindowHeader,
  FloatingWindowTitle,
  FloatingWindowTrigger,
  Label,
  Slider,
} from "glowyx-ui";
import { useRef } from "react";

export default function FloatingWindowBounded() {
  const canvas = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={canvas}
      className="relative flex h-96 w-full items-end overflow-hidden rounded-xl border border-border bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-[size:20px_20px] p-4"
    >
      <FloatingWindow
        bounds={canvas}
        form="window"
        defaultOpen
        initialPlacement="top-right"
        defaultSize={{ width: 240, height: 210 }}
        resizable="width"
      >
        <FloatingWindowTrigger render={<Button variant="outline" />}>Brush</FloatingWindowTrigger>
        <FloatingWindowContent>
          <FloatingWindowHeader>
            <FloatingWindowTitle>Brush</FloatingWindowTitle>
            <FloatingWindowControls actions={["move", "minimize", "close"]} />
          </FloatingWindowHeader>
          <FloatingWindowBody className="grid content-start gap-4">
            {["Size", "Softness"].map((name) => (
              <div key={name} className="grid gap-2">
                <Label>{name}</Label>
                <Slider aria-label={name} defaultValue={40} />
              </div>
            ))}
          </FloatingWindowBody>
        </FloatingWindowContent>
      </FloatingWindow>
    </div>
  );
}
