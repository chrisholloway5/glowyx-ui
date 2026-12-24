import { readSpamTrap, SpamTrap } from "glowyx-ui";
import { type CSSProperties, useState } from "react";
import { createRoot } from "react-dom/client";

const layouts: Record<string, CSSProperties> = {
  grid: { display: "grid", gap: 16 },
  column: { display: "flex", flexDirection: "column", gap: 16 },
  row: { display: "flex", gap: 16, width: "max-content" },
  // The box scrolls and holds nothing that is absolute.
  scrolling: { display: "grid", gap: 16, height: 40, overflow: "auto" },
};

/** Each layout twice: with the trap and without it. */
export function Layouts() {
  return Object.entries(layouts).flatMap(([name, style]) =>
    [true, false].map((trap) => (
      <form
        key={`${name} ${trap}`}
        data-testid={`${name}-${trap ? "with" : "without"}`}
        style={style}
      >
        {trap && <SpamTrap />}
        <input aria-label={`Name, ${name}`} />
        <button type="button">Save</button>
      </form>
    )),
  );
}

/** What a server would say about each kind of sending. */
export function Sending() {
  const [said, setSaid] = useState("");
  const judge = (form: HTMLFormElement) => {
    const { verdict, reasons } = readSpamTrap(new FormData(form), { minSeconds: 0.3 });
    setSaid([verdict, ...reasons].join(" "));
  };
  return (
    <form
      aria-label="Sending"
      onSubmit={(event) => {
        event.preventDefault();
        judge(event.currentTarget);
      }}
    >
      <SpamTrap />
      <input name="email" aria-label="Email" autoComplete="email" />
      <button type="submit">Send</button>
      <button type="button" onClick={(event) => judge(event.currentTarget.form as HTMLFormElement)}>
        Send without submitting
      </button>
      <output>{said}</output>
    </form>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <main>
      <Sending />
      <Layouts />
    </main>,
  );
}
