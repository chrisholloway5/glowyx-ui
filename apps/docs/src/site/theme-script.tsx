/**
 * Applies the saved theme (or the system's) and the wireframe look before the first paint, so a
 * dark-mode reader never sees a flash of the light theme. What one tab or frame saves, the others
 * take over. A page in a frame, as the templates are shown, leaves out the site's own header.
 */
const script = `(function(){var e=document.documentElement;function a(){try{var s=localStorage.getItem("glowyx-theme");var d=s?s==="dark":matchMedia("(prefers-color-scheme: dark)").matches;e.classList.toggle("dark",d);e.style.colorScheme=d?"dark":"light";e.classList.toggle("wireframe",localStorage.getItem("glowyx-wireframe")==="on")}catch(_){}}a();addEventListener("storage",a);if(self!==top)e.classList.add("framed")})()`;

export function ThemeScript() {
  // biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string written here, no user input
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
