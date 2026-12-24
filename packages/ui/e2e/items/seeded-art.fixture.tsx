// Seeded Art in boxes of several shapes, and with the widest initials: seeded-art.spec.ts measures them.
import { SeededArt } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Page() {
  return (
    <main>
      <div style={{ width: 160 }}>
        <SeededArt data-testid="wide" seed="a" />
        <SeededArt data-testid="square" seed="a" ratio="square" />
        <SeededArt data-testid="tall" seed="a" ratio="tall" />
        <SeededArt data-testid="own" seed="a" className="size-10" />
        <SeededArt data-testid="maze" seed="a" variant="maze" />
      </div>
      {["WW", "MWM", "Ag"].map((initials) => (
        <SeededArt
          key={initials}
          data-testid="initials"
          seed="a"
          ratio="square"
          detail="low"
          initials={initials}
          style={{ width: 200 }}
        />
      ))}
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
