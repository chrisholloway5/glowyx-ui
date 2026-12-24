import { TimelineChart } from "glowyx-ui";

const log = [
  { machine: "Press 1", state: "running", from: "2026-03-10T06:00", to: "2026-03-10T09:10" },
  { machine: "Press 1", state: "changeover", from: "2026-03-10T09:10", to: "2026-03-10T09:55" },
  { machine: "Press 1", state: "running", from: "2026-03-10T09:55", to: "2026-03-10T14:00" },
  { machine: "Press 2", state: "running", from: "2026-03-10T06:00", to: "2026-03-10T07:40" },
  { machine: "Press 2", state: "stopped", from: "2026-03-10T07:40", to: "2026-03-10T08:25" },
  { machine: "Press 2", state: "running", from: "2026-03-10T08:25", to: "2026-03-10T12:30" },
  { machine: "Press 2", state: "changeover", from: "2026-03-10T12:30", to: "2026-03-10T14:00" },
  { machine: "Oven", state: "changeover", from: "2026-03-10T06:00", to: "2026-03-10T07:00" },
  { machine: "Oven", state: "running", from: "2026-03-10T07:00", to: "2026-03-10T14:00" },
  { machine: "Packing", state: "running", from: "2026-03-10T06:30", to: "2026-03-10T10:45" },
  { machine: "Packing", state: "stopped", from: "2026-03-10T10:45", to: "2026-03-10T12:15" },
  { machine: "Packing", state: "running", from: "2026-03-10T12:15", to: "2026-03-10T14:00" },
];

export default function TimelineChartBasic() {
  return (
    <TimelineChart
      data={log}
      laneKey="machine"
      startKey="from"
      endKey="to"
      stateKey="state"
      states={[
        { value: "running", label: "Running", tone: "success" },
        { value: "changeover", label: "Changeover", tone: "warning" },
        { value: "stopped", label: "Stopped", tone: "error" },
      ]}
      legend="toggle"
      indexLabel="Machine"
      label="Machines in the early shift"
      locale="en-US"
      className="w-full max-w-2xl"
    />
  );
}
