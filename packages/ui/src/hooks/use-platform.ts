"use client";

import { type Platform, platformOf } from "../lib/platform.js";
import { useStore } from "../lib/use-store.js";

export interface UsePlatformOptions {
  /**
   * What a server knows, for the first render: the text of the request's `User-Agent` header, or what
   * `platformOf` made of it.
   */
  server?: Platform | (string & {}) | undefined;
}

export interface UsePlatformReturn {
  /** The visitor's system. `null` on a server and while its page wakes up, unless `server` tells it. */
  system: Platform | null;
  /** A Mac, an iPhone or an iPad: their shortcuts have ⌘ in place of Ctrl. */
  isApple: boolean;
  /** Android, or an iPhone or iPad. */
  isMobile: boolean;
}

const answer = (system: Platform | null): UsePlatformReturn => ({
  system,
  isApple: system === "macos" || system === "ios",
  isMobile: system === "android" || system === "ios",
});

/** One object for each, so that it is the same in every render. */
const answers: Readonly<Record<Platform, UsePlatformReturn>> = {
  windows: answer("windows"),
  macos: answer("macos"),
  linux: answer("linux"),
  chromeos: answer("chromeos"),
  android: answer("android"),
  ios: answer("ios"),
  unknown: answer("unknown"),
};
const none = answer(null);

function read(): Platform {
  // Chrome, Edge and their relatives, whose user agent says less from year to year.
  const { platform = "" } =
    (navigator as { userAgentData?: { platform?: string } }).userAgentData ?? {};
  const name = platform.toLowerCase().replace(/^chrom(e|ium) os$/, "chromeos");
  const system =
    name !== "unknown" && Object.hasOwn(answers, name)
      ? (name as Platform)
      : platformOf(navigator.userAgent);
  // An iPad says that it is a Mac, and no Mac has a touch screen.
  return system === "macos" && navigator.maxTouchPoints > 1 ? "ios" : system;
}

function known(server: string | undefined): UsePlatformReturn {
  if (server === undefined) return none;
  return answers[Object.hasOwn(answers, server) ? (server as Platform) : platformOf(server)];
}

const subscribeToNothing = () => () => {};

/**
 * Tells which system the visitor uses, to offer the right download first or to write ⌘ in place of Ctrl.
 *
 * It is what the browser says, and people can change that: never use it to find out what a browser can
 * do. For a finger or a mouse there is `useInputKind`, for the width `useBreakpoint`.
 */
export function usePlatform({ server }: UsePlatformOptions = {}): UsePlatformReturn {
  return useStore(
    subscribeToNothing,
    () => answers[read()],
    () => known(server),
  );
}
