import { Callout, CalloutActions, CalloutContent, CalloutTitle } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const sizes = ["sm", "md", "lg"] as const;
const tones = ["default", "brand", "info", "success", "warning", "error"] as const;
const variants = ["soft", "outline", "solid", "plain"] as const;

/** One without a title in each size. */
export function Untitled() {
  return sizes.map((size) => (
    <Callout key={size} tone="info" size={size} data-testid={`untitled-${size}`}>
      <CalloutContent>
        <p>Uploads are paused while the project moves to its new region, which takes an hour.</p>
        <p>You can go on working.</p>
      </CalloutContent>
    </Callout>
  ));
}

export function Wide() {
  return (
    <Callout tone="info" data-testid="wide">
      <CalloutTitle>https://example.com/{"a-very-long-address".repeat(8)}</CalloutTitle>
      <CalloutContent>
        <pre>{"curl https://example.com/v2/projects ".repeat(6)}</pre>
      </CalloutContent>
      <CalloutActions data-testid="no-actions" />
    </Callout>
  );
}

export function Links() {
  return variants.flatMap((variant) =>
    tones.map((tone) => (
      <Callout key={`${variant} ${tone}`} variant={variant} tone={tone} data-testid="linked">
        See <a href="#limits">the limits</a>.
      </Callout>
    )),
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <main>
      <Untitled />
      <Wide />
      <Links />
    </main>,
  );
}
