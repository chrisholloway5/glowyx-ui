// A row of reactions, for reactions.spec.ts.
import { Reactions } from "glowyx-ui";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    /** What was sent, such as "like true". */
    sent: string[];
  }
}
window.sent = [];

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <main style={{ padding: 60 }}>
      <Reactions
        label="Reactions to the photo"
        items={[
          { id: "like", count: 1, mine: true },
          { id: "love", count: 4, people: ["Ana Silva"] },
          { id: "wow", count: 2 },
        ]}
        onToggle={(id, mine) => {
          window.sent.push(`${id} ${mine}`);
        }}
      />
    </main>,
  );
}
