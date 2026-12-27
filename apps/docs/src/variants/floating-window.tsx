"use client";

import {
  FloatingWindow,
  FloatingWindowBody,
  FloatingWindowContent,
  FloatingWindowControls,
  FloatingWindowHeader,
  FloatingWindowTitle,
} from "glowyx-ui";
import { useRef } from "react";
import type { CombinationOf } from "../content/item.ts";
import type floatingWindow from "../content/items/floating-window.ts";

type Look = CombinationOf<typeof floatingWindow>;

export default function FloatingWindowVariant({ form, stage, resizable, state }: Look) {
  const room = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={room}
      // The window itself is only drawn in the browser. These tell the pictures apart before that.
      data-variant={[form, stage, resizable, state].join(" ")}
      className="relative h-64 w-72 overflow-hidden rounded-lg border border-border border-dashed"
    >
      <FloatingWindow
        defaultOpen
        bounds={room}
        form={form}
        stage={stage}
        resizable={resizable === "none" ? false : resizable}
        defaultSize={{ width: 240, height: 180 }}
      >
        <FloatingWindowContent
          // Only one of all the windows on this page is in front. Here each shows how it would look.
          className={state === "front" ? "border-input" : "border-border"}
        >
          <FloatingWindowHeader>
            <FloatingWindowTitle>Notes</FloatingWindowTitle>
            <FloatingWindowControls actions={["minimize", "maximize", "close"]} />
          </FloatingWindowHeader>
          <FloatingWindowBody>Ask about the second delivery before paying.</FloatingWindowBody>
        </FloatingWindowContent>
      </FloatingWindow>
    </div>
  );
}
