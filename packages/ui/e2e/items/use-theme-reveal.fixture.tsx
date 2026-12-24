import { useThemeReveal } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const toggle = () => document.documentElement.classList.toggle("dark");

export function Page() {
  const slow = useThemeReveal({ duration: 60_000 });
  const quick = useThemeReveal({ duration: 50 });
  return (
    <div>
      <header style={{ viewTransitionName: "site-header" }}>Header</header>
      <button
        type="button"
        style={{ position: "fixed", left: 100, top: 200, width: 40, height: 40 }}
        onClick={(event) => slow(toggle, event.currentTarget)}
      >
        Slow
      </button>
      <button
        type="button"
        style={{ position: "fixed", left: 300, top: 200, width: 60, height: 40 }}
        onClick={() => quick(toggle)}
      >
        Quick
      </button>
      <button
        type="button"
        style={{ position: "fixed", left: 400, top: 200, width: 60, height: 40 }}
        onClick={() =>
          quick(() => {
            throw new Error("no such theme");
          })
        }
      >
        Broken
      </button>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
