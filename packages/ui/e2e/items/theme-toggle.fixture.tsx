import { ThemeMenu, ThemeToggle, useThemeReveal } from "glowyx-ui";
import { type ReactNode, useState } from "react";

type Mode = "light" | "dark";
type Choice = Mode | "system";

const wear = (dark: boolean) => document.documentElement.classList.toggle("dark", dark);

/** A header that ends in the button, and what stands below it. */
function Header({ children }: { children: ReactNode }) {
  return (
    <div style={{ fontFamily: "Arial", padding: 16 }}>
      <header
        data-testid="header"
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}
      >
        <a href="#home">Home</a>
        {children}
      </header>
      <p data-testid="below" style={{ margin: 0 }}>
        Below
      </p>
    </div>
  );
}

/** As a theme package does it: the first render in the browser reads what the server couldn't know. */
function useStored<T extends Choice>(fallback: T) {
  const [theme, setTheme] = useState<T | undefined>(() =>
    typeof document === "undefined"
      ? undefined
      : ((localStorage.getItem("theme") as T | null) ?? fallback),
  );
  return [
    theme,
    (next: T) => {
      localStorage.setItem("theme", next);
      setTheme(next);
      wear(next === "dark");
    },
  ] as const;
}

export function Toggle() {
  const [theme, setTheme] = useStored<Mode>("light");
  return (
    <Header>
      <ThemeToggle value={theme} onValueChange={setTheme} />
    </Header>
  );
}

export function WithWord() {
  const [theme, setTheme] = useStored<Mode>("light");
  return (
    <Header>
      <ThemeToggle value={theme} onValueChange={setTheme} variant="outline" showLabel />
    </Header>
  );
}

export function Three() {
  const [theme, setTheme] = useStored<Choice>("system");
  return (
    <Header>
      <ThemeMenu value={theme} onValueChange={setTheme} />
      <button type="button">After</button>
    </Header>
  );
}

/** Nothing tells the button which theme it is. */
export function Unknown() {
  return (
    <Header>
      <ThemeToggle onValueChange={(next) => wear(next === "dark")} />
    </Header>
  );
}

/** Long runs, so that a test can look at them, and a button for either kind. */
export function Reveal() {
  const reveal = useThemeReveal({ duration: 60_000 });
  const [theme, setTheme] = useState<Choice>("light");
  return (
    <Header>
      <ThemeToggle
        value={theme === "dark" ? "dark" : "light"}
        onValueChange={(next, { trigger }) =>
          reveal(() => {
            setTheme(next);
            wear(next === "dark");
          }, trigger)
        }
      />
      <ThemeMenu
        value={theme}
        onValueChange={(next, { trigger }) =>
          reveal(() => {
            setTheme(next);
            wear(next === "dark");
          }, trigger)
        }
      />
    </Header>
  );
}
