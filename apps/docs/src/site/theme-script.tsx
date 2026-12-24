import { MOTION_KEY } from "./motion-key";

/**
 * Applies the saved theme (or the system's), the wireframe look and paused motion before the first
 * paint, so a dark-mode reader never sees a flash of the light theme. What one tab or frame saves,
 * the others take over. Each key is read by itself: with storage blocked the page still follows the
 * system. A page in a frame, as the templates are shown, leaves out the site's own header.
 */
export const themeScript = `(function(){var e=document.documentElement,c=e.classList;function r(k){try{return localStorage.getItem(k)}catch(_){return null}}function a(x){var s=r("glowyx-theme"),d=s?s==="dark":matchMedia("(prefers-color-scheme: dark)").matches;c.toggle("dark",d);e.style.colorScheme=d?"dark":"light";c.toggle("wireframe",r("glowyx-wireframe")==="on");if(r("${MOTION_KEY}")!=="off")delete e.dataset.motion;else if(!e.dataset.motion)e.dataset.motion=x?"paused":"off"}a();addEventListener("storage",a);if(self!==top)c.add("framed")})()`;

export function ThemeScript() {
  // biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string written here, no user input
  return <script dangerouslySetInnerHTML={{ __html: themeScript }} />;
}
