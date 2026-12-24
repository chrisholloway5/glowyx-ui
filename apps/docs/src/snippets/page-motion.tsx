"use client";

import { Button } from "glowyx-ui";
import { Pause, Play } from "lucide-react";
import { useSyncExternalStore } from "react";

const key = "glowyx-motion";
const isPaused = () => document.documentElement.dataset.motion === "paused";

function wasPaused(): boolean {
  try {
    return localStorage.getItem(key) === "off";
  } catch {
    return false; // Storage is blocked: the choice lasts until the page is reloaded.
  }
}

export function setPaused(paused: boolean): void {
  const root = document.documentElement;
  if (paused) root.dataset.motion = "paused";
  else delete root.dataset.motion;
  try {
    localStorage.setItem(key, paused ? "off" : "on");
  } catch {}
}

function subscribe(onChange: () => void) {
  // The choice from the last visit. Here, and not sooner, so that it can't upset hydration.
  if (wasPaused()) document.documentElement.dataset.motion = "paused";
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-motion"] });
  return () => observer.disconnect();
}

/** Give this to every effect: `<Aurora paused={usePaused()} />`. */
export function usePaused(): boolean {
  return useSyncExternalStore(subscribe, isPaused, () => false);
}

/** Not shown to people whose system asks for less motion: nothing moves for them. */
export function PauseButton() {
  const paused = usePaused();
  const Icon = paused ? Play : Pause;
  return (
    <Button
      variant="outline"
      size="sm"
      className="motion-reduce:hidden"
      onClick={() => setPaused(!paused)}
    >
      <Icon aria-hidden="true" />
      {paused ? "Play motion" : "Pause motion"}
    </Button>
  );
}
