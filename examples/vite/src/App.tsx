import { Button } from "glowyx-ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "glowyx-ui/dialog";
import { LineChart } from "glowyx-ui/line-chart";

const mugs = [
  { week: "1", sold: 31 },
  { week: "2", sold: 28 },
  { week: "3", sold: 34 },
  { week: "4", sold: 41 },
  { week: "5", sold: 46 },
  { week: "6", sold: 63 },
];

export function App() {
  return (
    <main>
      <h1>Glowyx UI starter</h1>
      <LineChart
        data={mugs}
        index="week"
        series={[{ key: "sold", label: "Mugs sold" }]}
        label="Mugs sold each week"
        locale="en-US"
      />
      <Dialog>
        <DialogTrigger render={<Button />}>Open the dialog</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>It works</DialogTitle>
            <DialogDescription>Change src/App.tsx and save to see it here.</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </main>
  );
}
