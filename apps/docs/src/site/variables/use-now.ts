"use client";

import { useEffect, useState } from "react";
import { useVisitTheme } from "../theme/apply";
import type { VariableRow } from "./rows.ts";

/** A minified file writes ".5" where ours has "0.5". */
const plain = (value: string) => value.replace(/\b0\./g, ".").replace(/\s+/g, " ").trim();

const nothing: Readonly<Record<string, string>> = {};

/**
 * What the variables are on this page, where the theme that the visitor has put on gives them another
 * value than ours in the same mode. Empty in our own theme.
 */
export function useNow(rows: readonly VariableRow[]): Readonly<Record<string, string>> {
  const worn = useVisitTheme();
  const [now, setNow] = useState(nothing);
  useEffect(() => {
    if (!worn) {
      setNow(nothing);
      return;
    }
    const root = document.documentElement;
    const read = () => {
      const style = getComputedStyle(root);
      const [dark, wireframe] = [
        root.classList.contains("dark"),
        root.classList.contains("wireframe"),
      ];
      if (wireframe) {
        setNow(nothing);
        return;
      }
      setNow(
        Object.fromEntries(
          rows.flatMap(([name, , , light, night]) => {
            const value = style.getPropertyValue(`--${name}`).trim();
            const ours = (dark && night) || light;
            return value && plain(value) !== plain(ours) ? [[name, value]] : [];
          }),
        ),
      );
    };
    read();
    // The mode's button changes the class, and with it every value.
    const observer = new MutationObserver(read);
    observer.observe(root, { attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, [worn, rows]);
  return now;
}
