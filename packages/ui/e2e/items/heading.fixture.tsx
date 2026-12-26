// Headings as a page without Tailwind has them, for heading.spec.ts.
import { Heading } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Page() {
  return (
    <main>
      <div data-testid="narrow" style={{ width: 240, display: "flex" }}>
        <Heading size="title-xl">Donaudampfschifffahrtsgesellschaftskapitaen</Heading>
      </div>
      <div style={{ width: 300 }}>
        <Heading size="display-lg" lines={2} data-testid="cut">
          Goggling eggy pygmy guppies jogging past a foggy quay in the grey of the day
        </Heading>
      </div>
    </main>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Page />);
