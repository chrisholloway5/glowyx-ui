// A long page with a bar fixed to its bottom, and tabs that go while the keyboard is open.
import { useKeyboardInset } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Page() {
  const { ref, open } = useKeyboardInset();
  return (
    <div style={{ height: 3000 }}>
      <form
        ref={ref}
        data-testid="bar"
        style={{ position: "fixed", insetInline: 0, bottom: "var(--glowyx-keyboard-inset, 0px)" }}
      >
        <input aria-label="Reply" />
        <p data-testid="tabs" hidden={open}>
          Tabs
        </p>
      </form>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
