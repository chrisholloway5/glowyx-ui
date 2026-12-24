import { createContext, type PointerEvent, type ReactNode } from "react";

/** One port of a step. Without an `id` it is the only one of its type. */
export interface WorkflowPortKey {
  id?: string | undefined;
  type: "in" | "out";
}

/** What a canvas tells a step that it draws, and what the step tells the canvas. */
export interface WorkflowNodeLink {
  /** A press on the step's header, but not on a button in it: the start of a drag. */
  onHandlePointerDown: (event: PointerEvent<HTMLElement>) => void;
  /** A press on a port: the start of a joint. */
  onPortPointerDown: (port: WorkflowPortKey, event: PointerEvent<HTMLElement>) => void;
  /** The titles of the steps that are joined to a port. */
  jointsOf: (port: WorkflowPortKey) => readonly string[];
  /** Whether somebody has tried to run the flow: from then on a required port without a joint is marked. */
  tried: boolean;
  /** The port that a joint being drawn would take hold of. */
  near?: WorkflowPortKey | null | undefined;
  /** Items that the canvas adds to the step's menu, such as "Join to…". */
  menu?: ReactNode | undefined;
}

/**
 * Set by a canvas round each of its steps. Without it a step is only drawn: nothing in it can be
 * dragged, and its ports are hidden from screen readers.
 * Kept free of "use client" so any module can import it.
 */
export const WorkflowNodeContext = createContext<WorkflowNodeLink | null>(null);
