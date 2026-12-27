"use client";

import { Button, useSteadyValue } from "glowyx-ui";
import { useEffect, useState } from "react";

export default function UseSteadyValueBasic() {
  const [draws, setDraws] = useState(0);
  const [size, setSize] = useState("Small");
  const [changes, setChanges] = useState(0);
  // A new object at each draw, and the same content until the size changes.
  const order = useSteadyValue({ drink: "Tea", size });

  useEffect(() => {
    if (order) setChanges((before) => before + 1);
  }, [order]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setDraws(draws + 1)}>
          Draw again
        </Button>
        <Button variant="outline" onClick={() => setSize(size === "Small" ? "Large" : "Small")}>
          Change the size
        </Button>
      </div>
      <p className="text-sm">
        {order.size} {order.drink}
      </p>
      <p className="text-muted-foreground text-sm">
        Drawn again {draws} times. The effect has run for {changes} orders.
      </p>
    </div>
  );
}
