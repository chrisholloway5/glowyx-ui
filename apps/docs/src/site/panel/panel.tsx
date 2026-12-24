"use client";

import type { ReactNode } from "react";
import type { Control } from "./control.ts";
import type { Template } from "./print.ts";

/** How the scene stands on the stage. */
export type Stage = "center" | "wide" | "fill";

/** What moves on the stage: the part whose `paused` stops it, and the one whose `loop` ends it. */
export interface Moves {
  part?: string;
  how: "always" | "once";
  loop?: string;
}

export interface PanelProps {
  title: string;
  stage: Stage;
  controls: readonly Control[];
  template: Template;
  moves?: Moves;
  /** The scene. */
  children: ReactNode;
}

/** A piece's live panel: the piece, its props to change, and the code for it. */
export function Panel({ children }: PanelProps) {
  return (
    <section aria-labelledby="playground">
      <h2 id="playground" className="sr-only">
        Playground
      </h2>
      {children}
    </section>
  );
}
