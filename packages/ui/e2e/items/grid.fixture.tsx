import { Grid, LayoutItem } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const Box = ({ name }: { name: string }) => <div data-testid={name} style={{ height: 20 }} />;
const word = "w".repeat(300);

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ margin: 0 }}>
    <Grid columns={3} gap="10px">
      <Box name="equal 1" />
      <p style={{ margin: 0 }}>{word}</p>
      <Box name="equal 3" />
    </Grid>
    <Grid columns="100px 1fr" gap="10px">
      <Box name="fixed" />
      <p data-testid="rest" style={{ margin: 0 }}>
        {word}
      </p>
    </Grid>
    <Grid data-testid="cards" minItemWidth="20rem" gap="10px">
      <Box name="card" />
    </Grid>
    <Grid data-testid="limited" minItemWidth="100px" maxColumns={7} gap="13px">
      {Array.from({ length: 12 }, (_, i) => `limited ${i}`).map((name) => (
        <Box key={name} name={name} />
      ))}
    </Grid>
    <Grid data-testid="spans" columns={{ base: 2, lg: 4 }} gap="10px">
      <LayoutItem data-testid="span 4" columnSpan={4} height="20px" />
      <LayoutItem columnSpan={2} height="20px">
        {/* Not a child of the grid itself, so this one goes by its own. */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)" }}>
          <LayoutItem data-testid="far span" columnSpan={6} />
        </div>
      </LayoutItem>
    </Grid>
    <Grid columns={4} gap="0px">
      <Grid data-testid="inner grid" columns={2} columnSpan={3} gap="0px">
        <LayoutItem data-testid="inner span" columnSpan={3} height="20px" />
      </Grid>
    </Grid>
    <Grid columns={2} rowHeight="equal" gap="0px">
      <div data-testid="low" />
      <div />
      <div style={{ height: 90 }} />
    </Grid>
  </main>,
);
