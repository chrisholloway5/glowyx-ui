"use client";

import { FONTS_KEY, STYLE_ID } from "../theme/keys";

export const HOME_THEME_KEY = "glowyx-home-theme";

/** What a visitor has made of the front page, for as long as the tab is open. */
export interface KeptVisit {
  /** The settings, as the theme maker's address has them. */
  query: string;
  /** The theme they make, ready to use. */
  css: string;
  /** Where the lamp stands, 0 to 1. */
  t: number;
}

/**
 * Before the first paint: the colour chosen earlier in this visit, and the lamp where it was left. The
 * fonts that somebody has put on the site stay, as site/theme-script.tsx has written them.
 */
export const homeScript = `(function(){try{var d=document,e=d.documentElement,k=JSON.parse(sessionStorage.getItem("${HOME_THEME_KEY}"));if(!k)return;var f="",s=d.getElementById("${STYLE_ID}");try{f=JSON.parse(localStorage.getItem("${FONTS_KEY}")).css||""}catch(_){}if(!s){s=d.createElement("style");s.id="${STYLE_ID}";e.append(s)}s.textContent=k.css+f;e.style.setProperty("--t",k.t)}catch(_){}})()`;

/** Written by the build and run by the browser. After a link inside the site `enterHome` does its work. */
export function HomeScript() {
  return (
    <script
      // React complains of a script that it draws in the browser, for that never runs. This isn't one there.
      type={typeof window === "undefined" ? undefined : "text/plain"}
      suppressHydrationWarning
      // biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string written here, no user input
      dangerouslySetInnerHTML={{ __html: homeScript }}
    />
  );
}
