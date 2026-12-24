// A range calendar in a box one can make narrow, and one in a popover.
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger, RangeCalendar } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const shared = { locale: "en-GB", today: "2026-12-10" } as const;

createRoot(document.getElementById("root") as HTMLElement).render(
  <main>
    <div data-testid="box">
      <RangeCalendar aria-label="Stay" caption="menus" showSummary {...shared} />
    </div>
    <button type="button">Elsewhere</button>
    <Popover>
      <PopoverTrigger>Dates</PopoverTrigger>
      <PopoverContent className="w-auto max-w-none">
        <PopoverTitle>Dates</PopoverTitle>
        <RangeCalendar aria-label="In a popover" {...shared} />
      </PopoverContent>
    </Popover>
  </main>,
);
