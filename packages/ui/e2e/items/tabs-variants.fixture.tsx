import {
  Dialog,
  DialogContent,
  DialogTitle,
  Tabs,
  TabsContent,
  TabsIndicator,
  TabsList,
  TabsTrigger,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const names = ["Overview", "Orders", "Products", "Customers", "Discounts", "Reports", "Staff"];

function Row({ overflow }: { overflow: "clip" | "arrows" | "menu" }) {
  const [value, setValue] = useState<string>("Overview");
  return (
    <section data-testid={overflow} style={{ width: 360 }}>
      <Tabs value={value} onValueChange={setValue}>
        <TabsList aria-label={overflow} overflow={overflow}>
          {names.map((name) => (
            <TabsTrigger key={name} value={name}>
              {name}
            </TabsTrigger>
          ))}
          <TabsIndicator />
        </TabsList>
        <TabsContent value={value}>All about {value}</TabsContent>
      </Tabs>
      <button type="button" onClick={() => setValue("Staff")}>
        Show staff
      </button>
    </section>
  );
}

/** The owner lets nobody go, and asks why. */
function Asking() {
  const [asks, setAsks] = useState(false);
  return (
    <section data-testid="asking" style={{ width: 200 }}>
      <Tabs
        defaultValue="Overview"
        onValueChange={(_, details) => {
          details.cancel();
          setAsks(true);
        }}
      >
        <TabsList aria-label="asking" overflow="menu">
          {names.map((name) => (
            <TabsTrigger key={name} value={name}>
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <Dialog open={asks} onOpenChange={setAsks}>
        <DialogContent>
          <DialogTitle>Leave without saving?</DialogTitle>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function Scene() {
  return (
    <>
      <Row overflow="clip" />
      <Row overflow="arrows" />
      <Row overflow="menu" />
      <Tabs defaultValue="b" data-testid="full" style={{ width: 600 }}>
        <TabsList aria-label="full" fullWidth variant="line">
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">Some more words</TabsTrigger>
          <TabsTrigger value="c">C</TabsTrigger>
        </TabsList>
      </Tabs>
      <Narrow />
      <Asking />
      <div style={{ height: 2000 }} />
    </>
  );
}

/** Mounted at each width, a row must find out at once what fits. A loop would leave nothing of the page. */
function Narrow() {
  return Array.from({ length: 24 }, (_, index) => 90 + index * 10).map((width) => (
    <Tabs key={width} defaultValue="Orders" data-testid="narrow" style={{ width }}>
      <TabsList aria-label={`${width}`} overflow="menu" variant="ghost">
        {names.slice(0, 4).map((name) => (
          <TabsTrigger key={name} value={name}>
            {name}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  ));
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Scene />);
