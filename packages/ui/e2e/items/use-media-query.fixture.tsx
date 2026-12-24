import { useMediaQuery } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Answer({ query, name }: { query: string; name: string }) {
  return <p data-testid={name}>{useMediaQuery(query) ? "yes" : "no"}</p>;
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <>
      <Answer name="wide" query="(min-width: 48rem)" />
      <Answer name="dark" query="(prefers-color-scheme: dark)" />
      <Answer name="print" query="print" />
    </>,
  );
}
