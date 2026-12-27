/**
 * What a live template says to the page that shows it in a frame, once it stands at an address of its own. The
 * other side is apps/docs/src/site/live-talk.ts. scripts/docs/other-addresses.ts puts it into each page, so a
 * template has nothing of it in its own files.
 */

/** Runs in the page, on its own: it can use nothing from outside but `home`, where the docs are. */
export function talk(home: string): void {
  if (parent === window) return;
  /** The key of ThemeProvider for whoever gives it none. */
  const key = "theme";
  const kept = () => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  /** The mode that the page around it knows of, so that nothing is said twice. */
  let known: string | undefined;
  const say = (word: object) => parent.postMessage(word, home);
  const sayPage = () => say({ page: location.pathname });

  addEventListener("message", ({ origin, source, data }) => {
    if (origin !== home || source !== parent || !data) return;
    const { mode, asks } = data;
    if (mode === "light" || mode === "dark") {
      known = mode;
      if (kept() !== mode) {
        try {
          localStorage.setItem(key, mode);
        } catch {}
        // As if another tab had done it: that is what ThemeProvider listens to.
        dispatchEvent(new StorageEvent("storage", { key, newValue: mode }));
      }
    }
    if (asks === true) sayPage();
  });

  // The template's own switch changes the class.
  new MutationObserver(() => {
    const text = kept();
    const device = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    const mode = text === "light" || text === "dark" ? text : device;
    if (known === undefined || mode === known) return;
    known = mode;
    say({ mode });
  }).observe(document.documentElement, { attributeFilter: ["class"] });

  const { navigation } = window as Window & { navigation?: EventTarget };
  if (navigation) navigation.addEventListener("currententrychange", sayPage);
  else {
    let last = location.pathname;
    setInterval(() => {
      if (location.pathname === last) return;
      last = location.pathname;
      sayPage();
    }, 500);
  }
  say({ page: location.pathname, awake: true });
}

/** The script for the head of a page. */
export function talkScript(home: string): string {
  const code = `(${talk})(${JSON.stringify(home)})`;
  if (code.includes("</")) throw new Error("live-talk.ts would end its own script element");
  return `<script>${code}</script>`;
}
