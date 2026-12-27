"use client";

import { Button } from "glowyx-ui";
import { Check } from "lucide-react";
import { type ComponentPropsWithoutRef, useState } from "react";
import { wear as look } from "../looks";
import { loadTheme, showTheme, useVisitTheme } from "../theme/apply";
import { WAY_BACK } from "../your-theme";

/** The press that counts: a slow file must not undo a later choice. */
let latest = 0;

export const wornMessage = (title: string) => `The site now uses ${title}. ${WAY_BACK}`;

/** Puts a theme on the whole site, and says what happened. */
export async function wear(
  { id, title }: { id: string; title: string },
  say: (message: string) => void,
): Promise<void> {
  latest += 1;
  const mine = latest;
  try {
    const theme = await loadTheme(id);
    if (mine !== latest) return;
    showTheme(theme);
    say(id === "theme" ? "The site is back in its own theme." : wornMessage(title));
  } catch {
    if (mine === latest) say(`${title} couldn't be loaded. Try again.`);
  }
}

export interface UseThemeProps
  extends Omit<ComponentPropsWithoutRef<typeof Button>, "className" | "onClick" | "children"> {
  /** A colour theme's: "theme" is our own. */
  id: string;
  title: string;
  /** Takes the words that say what happened. Without it the button says them itself, to a screen reader. */
  onSay?: (message: string) => void;
}

/** Dresses the whole site in a theme, and pressed again takes it off. */
export function UseTheme({ id, title, onSay, ...props }: UseThemeProps) {
  const worn = useVisitTheme();
  const ours = id === "theme";
  const on = ours ? worn === null : worn?.id === id;
  const [said, setSaid] = useState("");
  const say = onSay ?? setSaid;

  async function press() {
    if (!on && !ours) return wear({ id, title }, say);
    latest += 1;
    showTheme(null);
    say("The site is back in its own theme.");
  }

  return (
    <>
      <Button
        {...look("look-use-theme")}
        data-needs-script=""
        aria-pressed={on}
        aria-label={`Use on this site: ${title}`}
        {...props}
        onClick={press}
      >
        {on ? <Check aria-hidden="true" /> : null}
        Use on this site
      </Button>
      {onSay ? null : (
        <span role="status" className="text-sm empty:hidden">
          {said}
        </span>
      )}
    </>
  );
}
