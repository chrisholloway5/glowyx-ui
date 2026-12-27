import type { ReactNode } from "react";
import { pages } from "@/content/site";
import { Brand } from "../brand";

export interface FocusStep {
  /** One or two words: "Your dates". */
  label: string;
  /** Where a step that is done can be changed. Without one it isn't a link. */
  href?: string;
}

export const labels = {
  /** What a screen reader hears after the name in the logo. */
  home: "Home",
  /** The name of the list of steps, for a screen reader. */
  progress: "Progress",
  /** After the name of a step, for a screen reader. */
  done: "done",
  /** Stands in the place of the list where that has no room. */
  position: (at: number, count: number) => `Step ${at} of ${count}`,
  /** After the last step. */
  finished: "All done",
};

export const brand: ReactNode = <Brand />;

/** Two to five steps of one errand, or none as here. */
export const steps: readonly FocusStep[] = [];

/** Somebody to ask, or `null`. `label` is read out, and `detail` is what people see where there is room. */
export const help: { label: string; detail: string; href: string } | null = {
  label: pages.help.title,
  detail: "Get help",
  href: pages.help.href,
};

/** The way out, or `null`. The sign with the name is one already. */
export const leave: { label: string; href: string } | null = null;
