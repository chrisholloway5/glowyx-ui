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

/** With its script before all that is drawn, as an app has it in the head. */
export function WithScript() {
  return (
    <>
      <ThemeScript />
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
