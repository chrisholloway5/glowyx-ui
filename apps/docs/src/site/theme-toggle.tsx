"use client";

import { Button, Toggle } from "glowyx-ui";
import { Moon, SquareDashed, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

const has = (name: string) => () => document.documentElement.classList.contains(name);
const useRootClass = (name: string) => useSyncExternalStore(subscribe, has(name), () => false);

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private mode or storage blocked: the switch still works for this visit.
  }
}

/** Switches the whole site, and with it every example: light or dark, and either as a wireframe. */
export function ThemeToggle() {
  const dark = useRootClass("dark");
  const wireframe = useRootClass("wireframe");

  function toggleDark() {
    const root = document.documentElement;
    root.classList.toggle("dark", !dark);
    root.style.colorScheme = dark ? "light" : "dark";
    save("glowyx-theme", dark ? "light" : "dark");
  }

  function setWireframe(on: boolean) {
    document.documentElement.classList.toggle("wireframe", on);
    save("glowyx-wireframe", on ? "on" : "off");
  }

  return (
    <div className="flex items-center">
      <Toggle size="icon" aria-label="Wireframe" pressed={wireframe} onPressedChange={setWireframe}>
        <SquareDashed aria-hidden="true" />
      </Toggle>
      <Button
        variant="ghost"
        size="icon"
        aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
        onClick={toggleDark}
      >
        {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
      </Button>
    </div>
  );
}
