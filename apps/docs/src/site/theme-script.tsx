/**
 * Applies the saved theme (or the system's) before the first paint, so a dark-mode
 * reader never sees a flash of the light theme.
 */
const script = `(function(){try{var s=localStorage.getItem("glowyx-theme");var d=s?s==="dark":matchMedia("(prefers-color-scheme: dark)").matches;var e=document.documentElement;e.classList.toggle("dark",d);e.style.colorScheme=d?"dark":"light"}catch(_){}})()`;

export function ThemeScript() {
  // biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string written here, no user input
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
