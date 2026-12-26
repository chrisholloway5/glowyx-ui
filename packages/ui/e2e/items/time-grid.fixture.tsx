import {
  TimeGrid,
  TimeGridAllDay,
  TimeGridColumn,
  TimeGridHeader,
  type TimeGridItem,
  useTimeGrid,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

// Long ago, so that none of them is ever today.
const days = [21, 22, 23, 24, 25, 26, 27].map((day) => `2020-12-${day}`);

function Point() {
  const { pointAt } = useTimeGrid();
  const [text, setText] = useState("");
  return (
    <button
      type="button"
      style={{ position: "absolute", insetInlineStart: 0, top: 0, zIndex: 50 }}
      onClick={() => {
        const slot = document.querySelector('[aria-label="Wednesday 23 December, 09:30"]');
        const { left, top } = (slot as Element).getBoundingClientRect();
        const point = pointAt(left + 5, top + 1);
        setText(`${point?.columnId} ${Math.floor(point?.minutes ?? 0)}`);
      }}
    >
      Point {text}
    </button>
  );
}

function Demo() {
  const [width, setWidth] = useState(900);
  const [count, setCount] = useState(0);
  const [items, setItems] = useState<Record<string, TimeGridItem[]>>({
    "2020-12-22": [{ id: "long", top: 600, height: 240 }],
  });
  const [picked, setPicked] = useState("nothing");
  // Another `key` makes a new grid, which starts in something closed or in something drawn smaller.
  const [start, setStart] = useState<"open" | "closed" | "small">("open");
  return (
    <>
      {[900, 500, 340].map((each) => (
        <button key={each} type="button" onClick={() => setWidth(each)}>
          {each} wide
        </button>
      ))}
      <button
        type="button"
        onClick={() => setItems({ "2020-12-22": [{ id: "swim", top: 360, height: 60 }] })}
      >
        New data
      </button>
      <button type="button" onClick={() => setStart("closed")}>
        New one, closed
      </button>
      <button type="button" onClick={() => setStart("small")}>
        New one, small
      </button>
      <output>
        {count} in sight, {picked}
      </output>
      <div
        key={start}
        data-testid="round"
        style={{
          width,
          display: start === "closed" ? "none" : "block",
          transform: start === "small" ? "scale(0.5)" : undefined,
        }}
      >
        <TimeGrid
          aria-label="Week"
          locale="en-GB"
          timeZone="Europe/Berlin"
          style={{ height: 420 }}
          columns={days.map((date) => ({ id: date, date }))}
          startHour={7}
          scrollTo="09:00"
          onVisibleColumnsChange={setCount}
          onSlotPress={(id, minutes) => setPicked(`${id} ${minutes}`)}
          onSlotRange={(id, from, to) => setPicked(`${id} ${from}-${to}`)}
        >
          <TimeGridHeader>
            <TimeGridAllDay lanes={[[{ id: "fair", column: 1, span: 2 }]]}>
              {() => <button type="button">Book fair</button>}
            </TimeGridAllDay>
          </TimeGridHeader>
          {days.map((date) => (
            <TimeGridColumn key={date} columnId={date} items={items[date]}>
              {({ id }) => <button type="button">{id}</button>}
            </TimeGridColumn>
          ))}
          <Point />
        </TimeGrid>
      </div>
    </>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Demo />);
