"use client";

import { useCallback, useRef } from "react";
import { useStableCallback } from "./use-stable-callback.js";

export interface NotificationMessage {
  /** The words under the title. */
  body?: string | undefined;
  /** The address of a picture. */
  icon?: string | undefined;
  /**
   * The name of the conversation or the job. A newer message with the same tag takes the place of the
   * older one, also one of another tab. Without it, one with the same words does.
   */
  tag?: string | undefined;
  /** Without a sound. Default `false`. */
  silent?: boolean | undefined;
  /** Called when the message is pressed, once the tab is in front. Not on Android. */
  onPress?: (() => void) | undefined;
}

export interface UseNotificationOptions {
  /** Shows nothing while people are in the page, where a Toast is right. Default `true`. */
  onlyAway?: boolean | undefined;
}

export interface UseNotificationReturn {
  /**
   * Gives a message to the system. `false` when it wasn't taken: no permission, no way to show it, or
   * people are in the page. The promise never rejects. `true` doesn't mean that anybody saw it.
   */
  notify: (title: string, message?: NotificationMessage) => Promise<boolean>;
  /** Takes back the message with this tag, or all of this component. */
  clear: (tag?: string) => void;
}

/** In another tab or program. Nobody can tell whether they still see a window beside the one they work in. */
const isAway = () => document.visibilityState === "hidden" || !document.hasFocus();

/** What the page has shown, also from components that have gone since. It is taken back when people return. */
const open = new Set<Notification>();

function takeBack() {
  if (isAway()) return;
  for (const message of [...open]) {
    forget(message);
    message.close();
  }
}

function keep(message: Notification) {
  open.add(message);
  if (open.size > 1) return;
  window.addEventListener("focus", takeBack);
  document.addEventListener("visibilitychange", takeBack);
}

function forget(message: Notification) {
  if (!open.delete(message) || open.size > 0) return;
  window.removeEventListener("focus", takeBack);
  document.removeEventListener("visibilitychange", takeBack);
}

/** Chrome on Android has `Notification`, but only a service worker may show one there. */
async function throughWorker(title: string, options: NotificationOptions & { tag: string }) {
  const registration = await navigator.serviceWorker?.getRegistration();
  if (!registration) return undefined;
  return async () => {
    await registration.showNotification(title, options);
    return (await registration.getNotifications({ tag: options.tag })).at(-1);
  };
}

/**
 * Tells people outside of the page that something has happened, with a message of the system: a build
 * is done, somebody has written. Its messages go when people come back to the page.
 *
 * It never asks for permission: `usePermission("notifications")` does, after a press.
 */
export function useNotification({
  onlyAway = true,
}: UseNotificationOptions = {}): UseNotificationReturn {
  const shown = useRef(new Map<string, Notification>());
  /** Those that a worker is about to show. `clear` takes them out. */
  const coming = useRef(new Set<{ tag: string }>());

  const clear = useCallback((tag?: string) => {
    for (const one of [...coming.current]) {
      if (tag === undefined || one.tag === tag) coming.current.delete(one);
    }
    for (const [key, message] of [...shown.current]) {
      if (tag !== undefined && key !== tag) continue;
      shown.current.delete(key);
      forget(message);
      message.close();
    }
  }, []);

  const notify = useStableCallback(async (title: string, message: NotificationMessage = {}) => {
    const { body = "", icon, tag = `${title}\n${body}`, silent = false, onPress } = message;
    const isUnwanted = () => onlyAway && !isAway();
    if (
      isUnwanted() ||
      typeof Notification === "undefined" ||
      Notification.permission !== "granted"
    ) {
      return false;
    }
    // Without a word on the sound the device goes by its own settings.
    const options = { body, tag, ...(silent && { silent }), ...(icon && { icon }) };
    // First, for one that takes the place of another comes without a sound.
    clear(tag);
    try {
      const made = new Notification(title, options);
      shown.current.set(tag, made);
      keep(made);
      made.onclick = () => {
        window.focus();
        made.close();
        onPress?.();
      };
      made.onclose = () => {
        forget(made);
        if (shown.current.get(tag) === made) shown.current.delete(tag);
      };
      return true;
    } catch {
      // The way through a worker takes a moment, in which people may come back.
    }
    const mine = { tag };
    coming.current.add(mine);
    const isOff = () => isUnwanted() || !coming.current.has(mine);
    try {
      const show = await throughWorker(title, options);
      if (!show || isOff()) return false;
      const made = await show();
      if (made && isOff()) made.close();
      else if (made) {
        shown.current.set(tag, made);
        keep(made);
      }
      return true;
    } catch {
      return false;
    } finally {
      coming.current.delete(mine);
    }
  });

  return { notify, clear };
}
