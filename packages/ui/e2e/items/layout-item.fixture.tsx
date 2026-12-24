import { Avatar, Button, LayoutItem, Stack } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const grid = { display: "grid", gridTemplateColumns: "repeat(2, 100px)" };
const places = [
  "top-start",
  "top",
  "top-end",
  "start",
  "center",
  "end",
  "bottom-start",
  "bottom",
  "bottom-end",
] as const;

function Scenes() {
  return (
    <main style={{ margin: 24, width: 700 }}>
      <Stack
        data-testid="parent"
        direction={{ base: "column", md: "row" }}
        height="200px"
        gap="10px"
        align="center"
      >
        <LayoutItem data-testid="fill" width="fill" height="fill">
          a
        </LayoutItem>
        <LayoutItem data-testid="fill width" width="fill">
          b
        </LayoutItem>
        <LayoutItem data-testid="fill height" height="fill">
          c
        </LayoutItem>
        <LayoutItem data-testid="fixed" width="90px" height="30px" />
      </Stack>

      {/* A column in a row: it fills along the row, whatever its own direction is. */}
      <Stack direction="row" gap="0" width="600px">
        <Stack data-testid="stack fills" width="fill" direction="column">
          <LayoutItem data-testid="inner fills" width="fill">
            a
          </LayoutItem>
        </Stack>
        <Stack data-testid="stack fills twice" width="fill" grow={2} direction="column">
          b
        </Stack>
      </Stack>

      {/* Not a child of the Stack: 100% of what is around it. */}
      <Stack direction="row" width="600px">
        <div style={{ width: 300, height: 50, flex: "none" }}>
          <LayoutItem
            data-testid="deep"
            width="fill"
            height="fill"
            render={<button type="button">a</button>}
          />
        </div>
      </Stack>

      <Stack direction="row" width="600px" gap="0">
        <LayoutItem data-testid="at most" width="fill" maxWidth="100px" />
        <LayoutItem data-testid="at least" width="fill" minWidth="300px" />
        <LayoutItem width="fill" />
      </Stack>
      <Stack height="100px" gap="0">
        <LayoutItem data-testid="at most tall" height="fill" maxHeight="20px" />
        <LayoutItem data-testid="at least tall" height="fill" minHeight="70px" />
      </Stack>

      <Stack direction="row" width="600px" gap="20px">
        <LayoutItem data-testid="half" width="50%">
          a
        </LayoutItem>
        <LayoutItem width="50%">b</LayoutItem>
      </Stack>

      <Stack data-testid="row" direction="row" width="hug" gap="10px">
        <LayoutItem width="50px" height="50px" />
        {places.map((place) => (
          <LayoutItem
            key={place}
            data-testid={`at ${place}`}
            place={place}
            inset={place === "top-end" ? "-5px" : "2px"}
            width={place === "bottom" ? "fill" : undefined}
          >
            <i style={{ display: "block", width: 10, height: 10 }} />
          </LayoutItem>
        ))}
        <LayoutItem width="50px" height="50px" />
      </Stack>

      {/* What has a size of its own keeps it, in the middle of an edge too. */}
      <Stack width="200px" height="100px">
        <LayoutItem data-testid="placed button" place="end" render={<Button size="sm" />}>
          Clear
        </LayoutItem>
        <LayoutItem data-testid="placed avatar" place="center" render={<Avatar />} />
      </Stack>

      <Stack direction="row" width="200px" gap="10px">
        <LayoutItem data-testid="auto" width={{ base: "fill", sm: "auto" }}>
          {"Many short words. ".repeat(10)}
        </LayoutItem>
        <LayoutItem width="50px" />
      </Stack>

      <div data-testid="grid" style={grid}>
        <LayoutItem data-testid="spans" columnSpan={2}>
          a
        </LayoutItem>
        <LayoutItem
          data-testid="spans too many"
          columnSpan={4}
          style={{ "--glowyx-columns": 2 } as object}
        >
          b
        </LayoutItem>
        <LayoutItem
          data-testid="spans past the end"
          columnStart={2}
          columnSpan={2}
          style={{ "--glowyx-columns": 2 } as object}
        >
          d
        </LayoutItem>
        <LayoutItem data-testid="starts second" columnStart={2} rowSpan={2} height="fill">
          c
        </LayoutItem>
      </div>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Scenes />);
