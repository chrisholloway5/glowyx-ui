"use client";

import { MOTION_KEY } from "./motion-key";
import { FONTS_KEY, STYLE_ID, THEME_KEY } from "./theme/keys";

/**
 * Applies what the visitor has chosen before the first paint, so that nobody sees a flash of another
 * page: light or dark (or the system's), the wireframe look, paused motion, and a theme and fonts of
 * their own. What one tab or frame saves, the others take over. Each key is read by itself: with
 * storage blocked the page still follows the system.
 *
 * A page in a frame, as the sections are shown, leaves out the site's own header and wears what the
 * page around it wears, a theme that is only tried on too.
 */
export const themeScript = `(function(){var d=document,e=d.documentElement,c=e.classList,i="${STYLE_ID}";function r(k){try{return localStorage.getItem(k)}catch(_){return null}}function s(k){try{return JSON.parse(r(k)).css||""}catch(_){return""}}function t(){var x=null,y=d.getElementById(i);try{if(self!==top)x=(parent.document.getElementById(i)||{textContent:""}).textContent}catch(_){}if(x===null){x=s("${THEME_KEY}")+s("${FONTS_KEY}");if(x)e.dataset.theme="custom";else delete e.dataset.theme}if(!x){if(y)y.remove();return}if(!y){y=d.createElement("style");y.id=i;e.append(y)}y.textContent=x}function a(x){var s=r("glowyx-theme"),k=s?s==="dark":matchMedia("(prefers-color-scheme: dark)").matches;c.toggle("dark",k);e.style.colorScheme=k?"dark":"light";c.toggle("wireframe",r("glowyx-wireframe")==="on");if(r("${MOTION_KEY}")!=="off")delete e.dataset.motion;else if(!e.dataset.motion)e.dataset.motion=x?"paused":"off";if(!x||!x.key||/custom/.test(x.key))t()}a();addEventListener("storage",a);if(self!==top)c.add("framed")})()`;

/** In a client file, or the script would stand in the data of every page as well. */
export function ThemeScript() {
  // biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string written here, no user input
  return <script dangerouslySetInnerHTML={{ __html: themeScript }} />;
}
