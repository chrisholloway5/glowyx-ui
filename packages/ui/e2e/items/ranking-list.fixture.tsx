// Two questions in an app without Tailwind, for ranking-list.spec.ts.
import { RankingList } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const items = ["Price", "Range", "Space", "Looks", "Sound"].map((label) => ({
  value: label.toLowerCase(),
  label,
  // One of them is taller than the others.
  description: label === "Range" ? "How far it goes before it has to be charged again" : undefined,
}));

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ width: 300, padding: 20 }}>
    <RankingList aria-label="All" controls="both" items={items} />
    <hr />
    <form aria-label="Survey">
      <RankingList aria-label="Few" max={2} items={items} />
      <button type="reset">Start again</button>
    </form>
    {/* Something to scroll to. */}
    <div style={{ height: 900 }} />
  </main>,
);
