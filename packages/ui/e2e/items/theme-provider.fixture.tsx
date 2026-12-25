import { ThemeProvider, ThemeScript, useTheme } from "glowyx-ui";

function Switch() {
  const { mode, resolvedMode, settings, setMode, setSettings, reset } = useTheme();
  return (
    <>
      <style>
        {".box{width:60px;height:60px;background:var(--foreground);transition:background 2s}"}
      </style>
      <div className="box" />
      <output>{`${mode} ${resolvedMode} ${settings.wireframe ? "wireframe" : "plain"}`}</output>
      <button type="button" onClick={() => setMode(resolvedMode === "dark" ? "light" : "dark")}>
        Switch
      </button>
      <button type="button" onClick={() => setSettings({ wireframe: !settings.wireframe })}>
        Wireframe
      </button>
      <button type="button" onClick={reset}>
        Reset
      </button>
    </>
  );
}

export function Page() {
  return (
    <ThemeProvider themeColor>
      <Switch />
    </ThemeProvider>
  );
}

/** For the head of the page, as in an app. */
export function Script() {
  return <ThemeScript />;
}

/** With a script for React to take over too, which it doesn't do in the head here. */
export function WithScript() {
  return (
    <>
      <Script />
      <Page />
    </>
  );
}

export function WithTransition() {
  return (
    <ThemeProvider transition>
      <Switch />
    </ThemeProvider>
  );
}

export function WithCookie() {
  return (
    <ThemeProvider storage="cookie" storageKey="look">
      <Switch />
    </ThemeProvider>
  );
}
