"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePageVisible } from "./use-page-visible.js";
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
  /** Shows nothing while people see the page, where a Toast is right. Default `true`. */
  onlyHidden?: boolean | undefined;
}

export interface UseNotificationReturn {
  /**
   * Gives a message to the system. `false` when it wasn't taken: no permission, no way to show it, or
   * people see the page. The promise never rejects. `true` doesn't mean that anybody saw it.
   */
  notify: (title: string, message?: NotificationMessage) => Promise<boolean>;
  /** Takes back the message with this tag, or all of this component. */
  clear: (tag?: string) => void;
}

const isHidden = () => document.visibilityState === "hidden";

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
 * is done, somebody has written. It takes its messages back when the page is seen again.
 *
 * It never asks for permission: `usePermission("notifications")` does, after a press.
 */
export function useNotification({
  onlyHidden = true,
}: UseNotificationOptions = {}): UseNotificationReturn {
  const isSeen = usePageVisible();
  const shown = useRef(new Map<string, Notification>());

  const clear = useCallback((tag?: string) => {
    for (const [key, message] of [...shown.current]) {
      if (tag !== undefined && key !== tag) continue;
      shown.current.delete(key);
      message.close();
    }
  }, []);

  useEffect(() => {
    if (isSeen) clear();
  }, [isSeen, clear]);

  const notify = useStableCallback(async (title: string, message: NotificationMessage = {}) => {
    const { body = "", icon, tag = `${title}\n${body}`, silent = false, onPress } = message;
    const isUnwanted = () => onlyHidden && !isHidden();
    if (
      isUnwanted() ||
      typeof Notification === "undefined" ||
      Notification.permission !== "granted"
    ) {
      return false;
    }
    const options = { body, tag, silent, ...(icon && { icon }) };
    // First, for one that takes the place of another comes without a sound.
    clear(tag);
    try {
      const made = new Notification(title, options);
      shown.current.set(tag, made);
      made.onclick = () => {
        window.focus();
        made.close();
        onPress?.();
      };
      made.onclose = () => {
        if (shown.current.get(tag) === made) shown.current.delete(tag);
      };
      return true;
    } catch {
      // The way through a worker takes a moment, in which people may come back.
    }
    try {
      const show = await throughWorker(title, options);
      if (!show || isUnwanted()) return false;
      const made = await show();
      if (!made) return true;
      if (isUnwanted()) made.close();
      else shown.current.set(tag, made);
      return true;
    } catch {
      return false;
    }
  });

  return { notify, clear };
}
