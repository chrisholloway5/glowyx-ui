// The scenes of PersonLine. sample-people.spec.ts measures the narrow one.

import { createRoot } from "react-dom/client";
import { PersonLine, personById, samplePeople } from "../../src/components/ui/sample-people.js";

const longest = personById("wilhelmina-rautenbach-oosterhuizen");

/** Both sizes with every second line. The longest name keeps to the page at 320 px. */
export function Lines() {
  return (
    <div style={{ display: "grid", gap: 16 }}>
      {(["md", "sm"] as const).map((size) =>
        ([undefined, "role", "team", "email"] as const).map((detail) => (
          <PersonLine key={`${size}-${detail}`} person={longest} size={size} detail={detail} />
        )),
      )}
      <PersonLine person={personById("layla-haddadin")} withNativeName detail="role" />
      <PersonLine person={undefined} detail="role" />
      <PersonLine person={undefined} size="sm" />
    </div>
  );
}

export function Everybody() {
  return (
    <ul
      style={{
        display: "grid",
        gap: 16,
        gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 15rem), 1fr))",
        listStyle: "none",
        margin: 0,
        padding: 0,
      }}
    >
      {samplePeople.map((person) => (
        <li key={person.id} style={{ minWidth: 0 }}>
          <PersonLine person={person} detail="role" withNativeName />
        </li>
      ))}
    </ul>
  );
}

export function Narrow() {
  return (
    <div data-testid="narrow" style={{ width: "8rem" }}>
      <PersonLine person={longest} detail="email" />
    </div>
  );
}

const root = typeof document === "undefined" ? null : document.getElementById("root");
if (root) {
  createRoot(root).render(
    <>
      <Lines />
      <Narrow />
    </>,
  );
}
