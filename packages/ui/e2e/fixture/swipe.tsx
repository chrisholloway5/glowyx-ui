// A Drawer from each side that holds the parts a finger drags or scrolls. swipe.spec.ts opens them by name.
import {
  Drawer,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
  LineChart,
  ScrollArea,
  Slider,
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const data = Array.from({ length: 12 }, (_, i) => ({ day: `Day ${i + 1}`, visits: i + 1 }));

function App() {
  return (
    <main>
      {(["top", "right", "bottom", "left"] as const).map((side) => (
        <Drawer key={side} side={side}>
          <DrawerTrigger>{`Drawer ${side}`}</DrawerTrigger>
          <DrawerContent>
            <DrawerTitle>Filters</DrawerTitle>
            <p data-testid="text" style={{ width: "fit-content" }}>
              Choose a price.
            </p>
            <Slider data-testid="slider" defaultValue={50} aria-label="Price" />
            <Slider
              data-testid="upright"
              orientation="vertical"
              defaultValue={50}
              aria-label="Volume"
            />
            <LineChart
              data-testid="chart"
              data={data}
              index="day"
              series={[{ key: "visits", label: "Visits" }]}
              label="Visits a day"
              style={{ height: 140 }}
            />
            <ScrollArea data-testid="area" style={{ height: 100 }}>
              <div style={{ width: 900, height: 600 }}>Both ways</div>
            </ScrollArea>
            <Table data-testid="table">
              <TableBody>
                <TableRow>
                  <TableCell>
                    <div style={{ width: 900 }}>A wide row</div>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </DrawerContent>
        </Drawer>
      ))}
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
