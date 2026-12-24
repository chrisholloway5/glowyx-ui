// A range calendar in a box one can make narrow, one in a popover, and one out of use.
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
    <RangeCalendar
      aria-label="Out of use"
      months={1}
      disabled
      defaultValue={{ start: "2026-12-15", end: "2026-12-18" }}
      {...shared}
    />
  </main>,
);
