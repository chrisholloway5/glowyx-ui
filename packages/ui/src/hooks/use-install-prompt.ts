"use client";

import { useStore } from "../lib/use-store.js";

/**
 * `unavailable`: the browser offers nothing, or not yet. `ready`: it does, and `install` may ask.
 * `asking`: its question is open. `installed`: people said yes, or this is the app's own window.
 */
export type InstallPromptStatus = "unavailable" | "ready" | "asking" | "installed";

export interface UseInstallPromptReturn {
  /** `"unavailable"` on a server and in the first render. */
  status: InstallPromptStatus;
  /**
   * Opens the browser's question. Call it in a press: browsers refuse it elsewhere. Resolves with
   * whether people said yes, and never rejects.
   */
  install: () => Promise<boolean>;
}

/** What the browser hands over. TypeScript's DOM library has no type for it. */
interface InstallOffer extends Event {
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
  prompt: () => Promise<unknown>;
}

/** The windows of an installed app. `fullscreen` isn't one: any page can fill the screen. */
const OWN_WINDOW =
  "(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)";

let status: InstallPromptStatus = "unavailable";
let offer: InstallOffer | null = null;
/** The answer to the question that is open. */
let answer: Promise<boolean> | null = null;
const listeners = new Set<() => void>();

function set(next: InstallPromptStatus, nextOffer: InstallOffer | null = null) {
  offer = nextOffer;
  if (next === status) return;
  status = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Asks, and says what is so afterwards. */
async function ask(asked: InstallOffer): Promise<InstallPromptStatus> {
  try {
    await asked.prompt();
    return (await asked.userChoice).outcome === "accepted" ? "installed" : "unavailable";
  } catch (error) {
    // Not in a press. The browser has asked nothing, and the offer can still be used.
    const isUnused = error instanceof DOMException && error.name === "NotAllowedError";
    return isUnused ? "ready" : "unavailable";
  }
}

function install() {
  if (answer) return answer;
  if (!offer) return Promise.resolve(false);
  const asked = offer;
  set("asking", asked);
  answer = ask(asked).then((next) => {
    // Meanwhile there may be a newer offer, or the app is installed.
    if (offer === asked) {
      answer = null;
      set(next, next === "ready" ? asked : null);
    }
    return next === "installed";
  });
  return answer;
}

/**
 * The browser makes its offer once, often before the component that shows it is there. So this
 * listens as soon as the module is loaded, and all components share what it heard. Listening alone
 * changes nothing that people see.
 */
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    // Holds back the bar that some browsers show by themselves, but only for a component that is
    // there to offer it instead. The offer can be used in both cases.
    if (listeners.size > 0) event.preventDefault();
    answer = null;
    set("ready", event as InstallOffer);
  });
  const done = () => {
    answer = null;
    set("installed");
  };
  window.addEventListener("appinstalled", done);
  const own = window.matchMedia?.(OWN_WINDOW);
  if (own?.matches) done();
  // A page that has just been installed moves to a window of its own. This runs in every app that imports the
  // library, also with a matchMedia that a test made up without listeners.
  own?.addEventListener?.("change", () => {
    if (own.matches) done();
  });
}

/**
 * Offers to install a web app at a moment of your choice instead of the browser's. Many browsers
 * make no such offer; then `status` stays `"unavailable"`, and people install by the browser's menu.
 */
export function useInstallPrompt(): UseInstallPromptReturn {
  return {
    status: useStore(
      subscribe,
      () => status,
      () => "unavailable" as const,
    ),
    install,
  };
}
