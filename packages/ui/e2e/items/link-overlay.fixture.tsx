// Cards that open a link, as a page without Tailwind has them, for link-overlay.spec.ts.
import { Card, CardContent, CardHeader, Link, LinkArea, LinkOverlay, Truncate } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const [saved, setSaved] = useState(0);
  const [opened, setOpened] = useState(0);
  return (
    <main style={{ width: 360 }}>
      <LinkArea lift render={<Card />} data-testid="card">
        <CardHeader>
          <h3>
            {/* A new tab brings hidden words, whose box must not hold the surface. */}
            <LinkOverlay href="#post" newTab={false} onClick={() => setOpened(opened + 1)}>
              Baking in winter
            </LinkOverlay>
          </h3>
        </CardHeader>
        <CardContent>
          <p>Six minutes to read</p>
          <button type="button" onClick={() => setSaved(saved + 1)}>
            Save
          </button>{" "}
          <Link href="#bread">Bread</Link>
        </CardContent>
      </LinkArea>
      <output data-testid="counts">{`${opened} opened, ${saved} saved`}</output>
      <LinkArea selectable data-testid="selectable">
        <LinkOverlay href="https://example.org/invoice" newTab>
          Invoice 2041
        </LinkOverlay>
        <p>NL91 ABNA 0417 1643 00</p>
      </LinkArea>
      <LinkArea data-testid="long" style={{ width: 160 }}>
        <LinkOverlay href="#long">
          <Truncate>A title that is much too long for its card</Truncate>
        </LinkOverlay>
        <p>Two minutes</p>
      </LinkArea>
      <p>
        <LinkOverlay href="#alone">Alone</LinkOverlay>
      </p>
    </main>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Page />);
