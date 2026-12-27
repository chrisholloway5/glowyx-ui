import { ErrorBoundary, type ErrorBoundaryScope } from "glowyx-ui";
import { useState, version } from "react";

const WORDS = "Broken on purpose";

// While developing, React writes each error that it has caught to the console, which fails these tests.
if (typeof window !== "undefined") {
  const write = console.error;
  console.error = (...what: unknown[]) => {
    if (!what.some((part) => String(part).includes(WORDS))) write(...what);
  };
  // React 18 also lets the browser report it, as if nobody had caught it, unless the page says no. Not with
  // React 19: there it would hide an error that really gets past the boundary.
  if (version.startsWith("18.")) {
    window.addEventListener("error", (event) => {
      if (event.message.includes(WORDS)) event.preventDefault();
    });
  }
}

let isBroken = false;

function Part() {
  const [, draw] = useState(0);
  if (isBroken) throw new Error(WORDS);
  return (
    <button
      type="button"
      onClick={() => {
        isBroken = true;
        draw((n) => n + 1);
      }}
    >
      Break
    </button>
  );
}

function Scene({ scope }: { scope: ErrorBoundaryScope }) {
  return (
    <main style={{ padding: 16 }}>
      <button type="button">Before</button>
      <ErrorBoundary
        scope={scope}
        onError={() =>
          "a-very-long-id-that-no-line-can-hold-7f3a91c2e5d84b06a1c37f3a91c2e5d84b06a1c3"
        }
        onReset={() => {
          isBroken = false;
        }}
      >
        <Part />
      </ErrorBoundary>
      <button type="button">After</button>
    </main>
  );
}

export const Section = () => <Scene scope="section" />;
export const Page = () => <Scene scope="page" />;
export const Inline = () => <Scene scope="inline" />;
