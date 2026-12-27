import {
  PeriodStepper,
  PeriodStepperNext,
  PeriodStepperPicker,
  PeriodStepperPrevious,
  PeriodStepperRow,
  PeriodStepperToday,
} from "glowyx-ui";
import { useEffect, useState } from "react";

const settings = { locale: "en-US", timeZone: "UTC", now: "2026-12-24T12:00Z" } as const;

const withPicker = (
  <>
    <PeriodStepperRow>
      <PeriodStepperPrevious />
      <PeriodStepperPicker />
      <PeriodStepperNext />
    </PeriodStepperRow>
    <PeriodStepperToday />
  </>
);

export function Months() {
  return (
    <div style={{ padding: 20 }}>
      <PeriodStepper {...settings} defaultValue="2026-05" />
      <PeriodStepper {...settings} defaultValue="2026-05" variant="joined">
        {withPicker}
      </PeriodStepper>
    </div>
  );
}

export function Limit() {
  return (
    <div style={{ padding: 20 }}>
      <PeriodStepper {...settings} defaultValue="2026-11" max="today" />
      <button type="button">After</button>
    </div>
  );
}

/** Neither a value nor today, as from a server that has only just been asked. */
export function Arrival() {
  return (
    <div style={{ padding: 20 }}>
      <PeriodStepper units={["day", "week", "month"]} max="today" />
      <PeriodStepper variant="joined" defaultUnit="week">
        {withPicker}
      </PeriodStepper>
      <p>What stands below</p>
    </div>
  );
}

export function Rooms() {
  return (
    <>
      {[220, 280, 320].map((width) => (
        <div key={width} data-room={width} style={{ width, fontFamily: "Arial" }}>
          <PeriodStepper {...settings} defaultUnit="week" defaultValue="2026-W52" />
          <PeriodStepper
            {...settings}
            size="sm"
            variant="joined"
            defaultUnit="week"
            defaultValue="2026-W52"
          />
          <PeriodStepper {...settings} variant="joined">
            {withPicker}
          </PeriodStepper>
        </div>
      ))}
    </>
  );
}

export function Pickers() {
  return (
    <div style={{ padding: 20 }}>
      <PeriodStepper {...settings} units={["day", "week", "month"]} labels={{ period: "Month" }}>
        {withPicker}
      </PeriodStepper>
      <PeriodStepper {...settings} unit="day" labels={{ period: "Day" }}>
        {withPicker}
      </PeriodStepper>
      <PeriodStepper {...settings} unit="week" labels={{ period: "Week" }}>
        {withPicker}
      </PeriodStepper>
    </div>
  );
}

const inAddress = () => window.location.hash.slice(1) || "2026-10";

/** The month is in the address, as in an archive. */
export function Archive() {
  const [month, setMonth] = useState("2026-10");
  useEffect(() => {
    const read = () => setMonth(inAddress());
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  return (
    <div style={{ padding: 20 }}>
      <PeriodStepper {...settings} value={month} max="today" hrefFor={(value) => `#${value}`}>
        {withPicker}
      </PeriodStepper>
      <output>{month}</output>
    </div>
  );
}

/** A router that keeps the browser on the page. */
export function Router() {
  const [month, setMonth] = useState("2026-10");
  return (
    <div style={{ padding: 20 }}>
      <PeriodStepper
        {...settings}
        value={month}
        hrefFor={(value) => `/elsewhere/${value}`}
        onValueChange={(value, { event }) => {
          event.preventDefault();
          setMonth(value);
        }}
      >
        {withPicker}
      </PeriodStepper>
      <output>{month}</output>
    </div>
  );
}
