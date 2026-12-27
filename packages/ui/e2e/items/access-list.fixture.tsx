import { type AccessEntry, AccessList } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const rights = [
  { id: "view", label: "Can view" },
  { id: "own", label: "Owner" },
];
const first: AccessEntry[] = [
  { id: "a", kind: "person", name: "Anneliese-Katharina Oyelaran-Lindqvist", right: "own" },
  { id: "b", kind: "person", name: "Ben Okoro", detail: "ben@example.com", right: "view" },
  { id: "c", kind: "guest", name: "Lea Novak", right: "view", pending: true },
];

declare global {
  interface Window {
    /** Somebody else takes an entry away. */
    takeAway: (id: string) => void;
  }
}

function Sharing() {
  const [entries, setEntries] = useState(first);
  window.takeAway = (id) => setEntries((all) => all.filter((each) => each.id !== id));
  return (
    <div style={{ maxWidth: 640 }}>
      <AccessList
        entries={entries}
        rights={rights}
        owner="own"
        onRightChange={(id, right) =>
          setEntries((all) => all.map((each) => (each.id === id ? { ...each, right } : each)))
        }
        onRemove={(id) => setEntries((all) => all.filter((each) => each.id !== id))}
      />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Sharing />);
