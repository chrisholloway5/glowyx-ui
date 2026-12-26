import { BackToTop, BottomNav, BottomNavItem, Input } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const names = ["Home", "Search", "Calendar", "Messages", "Profile"];

function Scene() {
  const [floating, setFloating] = useState(false);
  const [long, setLong] = useState(false);
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100dvh" }}>
      <main style={{ flex: 1 }}>
        <button type="button" onClick={() => setFloating(true)}>
          Float
        </button>
        <button type="button" onClick={() => setLong(true)}>
          Long names
        </button>
        <Input aria-label="Name" />
        <div style={{ height: 3000 }} />
        <p data-testid="last">The last line</p>
        <BackToTop showOn="always" />
      </main>
      <BottomNav
        defaultValue="Home"
        hideOnScroll={floating}
        variant={floating ? "floating" : "bar"}
      >
        {names.map((name) => (
          <BottomNavItem
            key={name}
            value={name}
            label={long && name === "Messages" ? "Notifications" : name}
            icon={<svg viewBox="0 0 24 24" />}
          />
        ))}
      </BottomNav>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Scene />);
