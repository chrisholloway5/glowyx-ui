import { LayoutItem, Stack } from "glowyx-ui";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

const Box = ({ name, width = 60 }: { name: string; width?: number }) => (
  <div data-testid={name} style={{ width, height: 20, flex: "none" }} />
);

function Scene({ name, children }: { name: string; children: ReactNode }) {
  return (
    <section data-testid={name} style={{ marginBottom: 40 }}>
      {children}
    </section>
  );
}

function Scenes() {
  return (
    <main style={{ margin: 24 }}>
      <Scene name="long word">
        <Stack direction="row">
          <svg data-testid="icon" width="16" height="16" aria-hidden="true" />
          <p style={{ margin: 0 }}>{"w".repeat(200)}</p>
        </Stack>
      </Scene>
      <Scene name="long text">
        <Stack direction="row">
          <svg data-testid="icon beside text" width="16" height="16" aria-hidden="true" />
          <p style={{ margin: 0 }}>{"Many short words. ".repeat(60)}</p>
        </Stack>
      </Scene>

      <Scene name="spread">
        <Stack direction="row" justify="between" gap="10px" width="130px">
          <Box name="spread 1" />
          <Box name="spread 2" />
        </Stack>
      </Scene>

      <Scene name="by width">
        <Stack
          direction={{ base: "column", md: "row", xl: "column" }}
          gap={{ base: "4px", md: "12px" }}
        >
          <Box name="by width 1" />
          <Box name="by width 2" />
          <Stack data-testid="nested" direction="column" gap="6px">
            <Box name="nested 1" />
            <Box name="nested 2" />
          </Stack>
        </Stack>
      </Scene>

      <Scene name="panel">
        <div style={{ width: 300, containerType: "inline-size" }}>
          <Stack
            data-testid="narrow panel"
            respondTo="container"
            direction={{ base: "column", sm: "row" }}
          >
            <Stack data-testid="screen in a panel" direction={{ base: "column", sm: "row" }}>
              <Box name="p 1" />
            </Stack>
          </Stack>
        </div>
        <div style={{ width: 660, containerType: "inline-size" }}>
          <Stack
            data-testid="wide panel"
            respondTo="container"
            direction={{ base: "column", sm: "row" }}
          />
        </div>
      </Scene>

      <Scene name="reverse">
        <Stack direction="row" reverse gap="10px" width="300px">
          <Box name="reverse 1" />
          <Box name="reverse 2" />
        </Stack>
      </Scene>

      <Scene name="lines">
        <Stack
          data-testid="lines row"
          direction="row"
          wrap
          divider
          gap="20px"
          width="250px"
          style={{ marginInline: 20 }}
        >
          {["1", "2", "3", "4", "5"].map((name) => (
            <Box key={name} name={`lines ${name}`} />
          ))}
        </Stack>
      </Scene>

      <Scene name="overlap">
        <Stack
          data-testid="overlap row"
          direction="row"
          wrap
          overlap="20px"
          rowGap="5px"
          width="150px"
        >
          {["1", "2", "3", "4", "5"].map((name) => (
            <Box key={name} name={`overlap ${name}`} />
          ))}
        </Stack>
      </Scene>

      <Scene name="pile">
        <Stack direction="row" overlap="30px" onTop="first" render={<ul />}>
          {["1", "2", "3"].map((name) => (
            <li key={name} data-testid={`pile ${name}`} style={{ listStyle: "none" }}>
              <button type="button" style={{ width: 60, height: 40 }}>
                {name}
              </button>
            </li>
          ))}
        </Stack>
      </Scene>
      <Scene name="numbers">
        <Stack divider render={<ol style={{ listStyle: "decimal inside" }} />}>
          <li>One</li>
          <li>Two</li>
        </Stack>
      </Scene>
      <Scene name="heap">
        <Stack overlap="10px">
          <Box name="heap 1" />
          <LayoutItem place="top-end">x</LayoutItem>
          <Box name="heap 2" />
        </Stack>
      </Scene>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Scenes />);
