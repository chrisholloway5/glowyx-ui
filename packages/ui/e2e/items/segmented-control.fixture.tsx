import { SegmentedControl, SegmentedControlItem } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Period() {
  const [week, setWeek] = useState("Week");
  const [value, setValue] = useState("day");
  return (
    <>
      <SegmentedControl aria-label="Period" value={value} onValueChange={setValue}>
        <SegmentedControlItem value="day">Day</SegmentedControlItem>
        <SegmentedControlItem value="week">{week}</SegmentedControlItem>
        <SegmentedControlItem value="month">Month</SegmentedControlItem>
      </SegmentedControl>
      <button type="button" onClick={() => setWeek("The whole of this week")}>
        Longer
      </button>
      <button type="button" onClick={() => setValue("month")}>
        From code
      </button>
    </>
  );
}

const months = ["January", "February", "March", "April", "May", "June", "July", "August"];

createRoot(document.getElementById("root") as HTMLElement).render(
  <main>
    <Period />
    <div style={{ width: 240 }}>
      <SegmentedControl aria-label="Month" defaultValue="August">
        {months.map((month) => (
          <SegmentedControlItem key={month} value={month}>
            {month}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </div>
  </main>,
);
