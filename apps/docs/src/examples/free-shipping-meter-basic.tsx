"use client";

import { Button, FreeShippingMeter } from "glowyx-ui";
import { useState } from "react";

export default function FreeShippingMeterBasic() {
  const [notebooks, setNotebooks] = useState(2);
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <FreeShippingMeter value={notebooks * 14.5} goal={50} currency="EUR" locale="en-IE" />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => setNotebooks(notebooks + 1)}>
          Add a notebook
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={notebooks === 0}
          focusableWhenDisabled
          onClick={() => setNotebooks(notebooks - 1)}
        >
          Take one out
        </Button>
      </div>
    </div>
  );
}
