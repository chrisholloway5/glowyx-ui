import { TimelineChart } from "glowyx-ui";

const alarms = [
  { place: "Cold store", kind: "warm", at: "2026-03-09T03:20" },
  { place: "Cold store", kind: "warm", at: "2026-03-09T04:05" },
  { place: "Cold store", kind: "door", at: "2026-03-09T04:40" },
  { place: "Cold store", kind: "door", at: "2026-03-11T14:10" },
  { place: "Cold store", kind: "warm", at: "2026-03-14T22:45" },
  { place: "Loading dock", kind: "door", at: "2026-03-09T18:30" },
  { place: "Loading dock", kind: "door", at: "2026-03-10T19:15" },
  { place: "Loading dock", kind: "door", at: "2026-03-12T18:50" },
  { place: "Loading dock", kind: "door", at: "2026-03-12T19:40" },
  { place: "Loading dock", kind: "door", at: "2026-03-15T07:05" },
  { place: "Greenhouse", kind: "warm", at: "2026-03-11T12:35" },
  { place: "Greenhouse", kind: "warm", at: "2026-03-13T13:20" },
  { place: "Greenhouse", kind: "warm", at: "2026-03-13T15:10" },
];

export default function TimelineChartMoments() {
  return (
    <TimelineChart
      data={alarms}
      laneKey="place"
      startKey="at"
      stateKey="kind"
      states={[
        { value: "warm", label: "Too warm", tone: "error" },
        { value: "door", label: "Door left open", tone: "info" },
      ]}
      laneHeight="sm"
      indexLabel="Place"
      label="Alarms in the last week"
      locale="en-US"
      className="w-full max-w-2xl"
    />
  );
}
