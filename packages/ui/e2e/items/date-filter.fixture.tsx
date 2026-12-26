// A filter that is set, one in a box too narrow for its condition, a form in a side panel, and what the first one tells.
import { DateFilter, DateFilterContent, type DateFilterValue } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const [created, setCreated] = useState<DateFilterValue | null>({
    operator: "before",
    date: "2026-12-24",
  });
  return (
    <main>
      <DateFilter label="Created" locale="en-GB" value={created} onValueChange={setCreated} />
      <output>{JSON.stringify(created)}</output>
      <div data-testid="narrow" style={{ width: 160 }}>
        <DateFilter
          label="Shipped"
          locale="en-GB"
          defaultValue={{ operator: "between", start: "2026-12-01", end: "2026-12-24" }}
        />
      </div>
      <div data-testid="panel" style={{ width: 208 }}>
        <DateFilterContent
          live
          label="Paid"
          locale="en-GB"
          defaultValue={{ operator: "older", amount: 9999, unit: "month" }}
        />
      </div>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
