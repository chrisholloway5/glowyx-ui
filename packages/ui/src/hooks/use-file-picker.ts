"use client";

import { useEffect, useRef } from "react";
import { useStableCallback } from "./use-stable-callback.js";

declare const process: { env: { NODE_ENV?: string } };

/** What the dialog may show, and what happens with the answer. */
export interface UseFilePickerOptions {
  /**
   * A hint for the dialog, such as `"image/*,.pdf"`. People can still choose anything, so check the
   * answer with `checkFiles`.
   */
  accept?: string | undefined;
  /** Let people choose more than one file. Default `false`. */
  multiple?: boolean | undefined;
  /**
   * Ask for a whole folder instead of single files. Each file then has its `webkitRelativePath`.
   * Default `false`.
   */
  directory?: boolean | undefined;
  /** Opens the camera or the microphone at once, `"user"` for the front one. */
  capture?: "user" | "environment" | undefined;
  /** Called with the files that were chosen. */
  onFiles?: ((files: File[]) => void) | undefined;
  /** Called when the dialog was closed without a choice, or with an empty folder. */
  onCancel?: (() => void) | undefined;
}

export interface UseFilePickerReturn {
  /**
   * Opens the dialog and resolves to the files that were chosen, or to an empty list when the dialog
   * was closed, when a second press came, or when the component is gone. Call it in the press itself.
   */
  open: (overrides?: Partial<UseFilePickerOptions>) => Promise<File[]>;
}

/** A pick under way. Only the last one is kept, and it can be ended from outside. */
interface Pick {
  end: (files: File[], silent: boolean) => void;
}

/** Browsers open the dialog only as the answer to a press, and say nothing when it is not. */
function warnOutsideAPress() {
  if (process.env.NODE_ENV === "production") return;
  const activation = (navigator as Navigator & { userActivation?: { isActive: boolean } })
    .userActivation;
  if (activation && !activation.isActive) {
    console.warn(
      "Glowyx UI: useFilePicker was called outside a press. Call open() in the handler itself and not after an await: the browser then refuses the dialog without a word.",
    );
  }
}

/**
 * Opens the system's file dialog from any button, without an input of your own. `open()` gives the
 * files that were chosen, and an empty list when nothing was.
 */
export function useFilePicker(options: UseFilePickerOptions = {}): UseFilePickerReturn {
  /** The pick under way, if any. A second press drops it. */
  const going = useRef<Pick | undefined>(undefined);
  const isGone = useRef(false);

  // Whatever is left when the component is gone is taken out of the page and its answer dropped.
  useEffect(() => {
    isGone.current = false;
    return () => {
      isGone.current = true;
      going.current?.end([], true);
    };
  }, []);

  // The handlers of the newest render: people may look for a file for minutes.
  const tell = useStableCallback((files: File[], own?: Partial<UseFilePickerOptions>) => {
    if (files.length > 0) (own?.onFiles ?? options.onFiles)?.(files);
    else (own?.onCancel ?? options.onCancel)?.();
  });

  const open = useStableCallback(async (overrides?: Partial<UseFilePickerOptions>) => {
    if (isGone.current) return [];
    warnOutsideAPress();
    // The rules of a pick are read once, when it opens: new options do not change one under way.
    const rules = { ...options, ...overrides };
    going.current?.end([], true);

    const input = document.createElement("input");
    input.type = "file";
    if (rules.accept !== undefined) input.accept = rules.accept;
    if (rules.multiple === true) input.multiple = true;
    if (rules.directory === true) input.setAttribute("webkitdirectory", "");
    if (rules.capture !== undefined) input.capture = rules.capture;
    // Hidden, but still in the page: Safari forgets an input that is taken out before the answer.
    input.setAttribute("aria-hidden", "true");
    input.tabIndex = -1;
    input.style.cssText =
      "position:fixed;inset-block-start:0;inset-inline-start:0;inline-size:1px;block-size:1px;opacity:0;pointer-events:none;";

    return new Promise<File[]>((resolve) => {
      const finish = (files: File[], silent: boolean) => {
        input.removeEventListener("change", onChange);
        input.removeEventListener("cancel", onCancel);
        input.remove();
        if (going.current === pick) going.current = undefined;
        // Before the handlers, so that one that throws leaves nobody waiting.
        resolve(files);
        if (!silent) tell(files, overrides);
      };
      const onChange = () => finish(Array.from(input.files ?? []), false);
      const onCancel = () => finish([], false);

      const pick: Pick = { end: finish };
      going.current = pick;

      input.addEventListener("change", onChange);
      input.addEventListener("cancel", onCancel);
      document.body.append(input);
      input.click();
    });
  });

  return { open };
}
