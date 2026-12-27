// Pickers beside a full day, on a phone, with a slow server and in a form, for appointment-picker.spec.ts.
import {
  type Appointment,
  AppointmentPicker,
  AppointmentPickerCalendar,
  type AppointmentPickerProps,
  AppointmentPickerSlots,
  AppointmentPickerSummary,
  AppointmentPickerZone,
} from "glowyx-ui";
import { useRef, useState } from "react";

const settings = { locale: "en-GB", now: "2036-03-03T08:00:00Z" } as const;
const london = { ...settings, timeZone: "Europe/London" };
/** A moment in March 2036, or later with a day beyond 31. */
const at = (day: number, hour: number, minute = 0) =>
  new Date(Date.UTC(2036, 2, day, hour, minute)).toISOString();
/** Every quarter of an hour, all day long. */
const full = Array.from({ length: 40 }, (_, i) => at(5, 9, i * 15));
const few = [3, 5, 6, 12, 26].flatMap((day) => [at(day, 9), at(day, 11), at(day, 14)]);

export const Beside = () => (
  <div style={{ width: 600 }}>
    <AppointmentPicker
      {...london}
      data-glowyx-appointment-picker
      aria-label="Visit"
      slots={[...few, ...full]}
      defaultValue={{ start: at(5, 18, 15) }}
    />
    <div style={{ height: 1200 }} />
  </div>
);

export const Below = () => (
  <>
    <AppointmentPicker {...london} aria-label="Visit" layout="stacked" slots={few} />
    <div style={{ height: 600 }} />
  </>
);

export const Strip = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <div hidden={!open} style={{ width: 340 }}>
        <AppointmentPicker {...london} aria-label="Visit" layout="strip" slots={few} />
      </div>
    </>
  );
};

/** April takes long to come, and says when nobody waits for it any more. */
export const Slow = () => {
  const [log, setLog] = useState<string[]>([]);
  const answers = useRef(0);
  const getSlots: AppointmentPickerProps["getSlots"] = async ({ start, end }, { signal }) => {
    const month = start.slice(0, 7);
    signal.addEventListener("abort", () => setLog((last) => [...last, `left ${month}`]));
    await new Promise((done) => setTimeout(done, month === "2036-03" ? 1500 : 50));
    answers.current += 1;
    return [...few, at(33, 10)].filter((each) => each >= start && each < end);
  };
  return (
    <>
      <AppointmentPicker {...london} aria-label="Visit" getSlots={getSlots} />
      <output>{log.join(", ")}</output>
    </>
  );
};

export const Zones = () => (
  <AppointmentPicker
    {...settings}
    aria-label="Visit"
    defaultTimeZone="Europe/Berlin"
    slots={[at(4, 23, 30), at(5, 9), at(6, 9)]}
    duration={30}
  />
);

export const Hold = () => {
  const [value, setValue] = useState<Appointment | null>(null);
  const [sent, setSent] = useState("nothing");
  const reserve: AppointmentPickerProps["reserve"] = async ({ start }) => {
    await new Promise((done) => setTimeout(done, 150));
    if (start === at(3, 9)) throw new Error("Somebody was faster");
  };
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSent([...new FormData(event.currentTarget)].map((one) => one.join("=")).join("&"));
      }}
    >
      <AppointmentPicker
        {...london}
        aria-label="Visit"
        name="start"
        required
        slots={few}
        value={value}
        onValueChange={setValue}
        reserve={reserve}
        onError={() => {}}
      />
      <button type="submit">Book</button>
      <output>{sent}</output>
    </form>
  );
};

const wide = "W".repeat(40);
const arabic = "موعد مع الدكتورة ليلى الخطيب في العيادة";

/** Narrow places, long notes, and a text that runs the other way. */
export const Narrow = () => (
  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: 16 }}>
    {(["columns", "stacked", "strip"] as const).map((layout) =>
      [220, 280, 320].map((width) => (
        <div key={`${layout} ${width}`} data-narrow={layout} style={{ display: "flex", width }}>
          <AppointmentPicker
            {...settings}
            defaultTimeZone="America/Argentina/Buenos_Aires"
            aria-label={`${layout} ${width}`}
            layout={layout}
            duration={45}
            defaultValue={{ start: at(5, 14) }}
            slots={[
              { start: at(5, 14), note: wide },
              { start: at(5, 15), end: at(5, 18), note: arabic },
              { start: at(5, 16), seats: 1234 },
              ...few,
            ]}
          />
        </div>
      )),
    )}
  </div>
);

/** Nothing around it says how wide it is. */
export const Shrunk = () => (
  <div style={{ display: "inline-block" }}>
    <AppointmentPicker {...london} aria-label="Visit" slots={few} />
  </div>
);

export const Arabic = () => (
  <div style={{ width: 600 }}>
    <AppointmentPicker
      now={settings.now}
      locale="ar-EG"
      timeZone="Africa/Cairo"
      aria-label="موعد"
      slots={[{ start: at(5, 9), note: "with Dr Osei" }, at(5, 11), at(6, 9)]}
      defaultValue={{ start: at(5, 9), end: at(5, 10) }}
    />
  </div>
);

export const Parts = () => {
  const [value, setValue] = useState<Appointment | null>(null);
  return (
    <div style={{ width: 700 }}>
      <AppointmentPicker
        {...london}
        aria-label="Visit"
        slots={few}
        value={value}
        onValueChange={setValue}
      >
        <AppointmentPickerZone />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <AppointmentPickerSlots layout="list" />
          <AppointmentPickerCalendar />
        </div>
      </AppointmentPicker>
      <AppointmentPickerSummary {...london} value={value} />
    </div>
  );
};
