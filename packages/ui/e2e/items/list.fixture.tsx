// Lists as a page without Tailwind has them, for list.spec.ts.
import { List, ListItem } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const many = Array.from({ length: 120 }, (_, i) => `Item ${i + 1}`);

function Page() {
  return (
    <main style={{ width: 320 }}>
      <div data-testid="many" style={{ overflow: "hidden" }}>
        <List marker="number">
          {many.map((name) => (
            <ListItem key={name}>{name}</ListItem>
          ))}
        </List>
      </div>
      <List data-testid="few" marker="number">
        <ListItem>One</ListItem>
        <ListItem icon={<svg aria-hidden="true" viewBox="0 0 24 24" />}>Two</ListItem>
        <ListItem>Three</ListItem>
      </List>
      <List data-testid="down" marker="number" reversed start={100}>
        <ListItem>Hundred</ListItem>
        <ListItem>Ninety-nine</ListItem>
      </List>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", overflow: "hidden" }}>
        <List data-testid="jump" marker="number">
          <ListItem>One</ListItem>
          <ListItem value={12040}>Many</ListItem>
        </List>
        <p style={{ height: 300 }}>Something high</p>
      </div>
      <List data-testid="ticks" marker="check">
        <ListItem>Backups</ListItem>
        <ListItem>
          <h3 style={{ fontSize: 28, margin: 0 }}>Support</h3>
          <p>by mail and Donaudampfschifffahrtsgesellschaftskapitänsmütze</p>
        </ListItem>
      </List>
      <List data-testid="nothing">{[1].map(() => null)}</List>
    </main>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Page />);
