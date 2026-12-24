import { Status, type StatusProps } from "glowyx-ui";

const services: { name: string; tone: StatusProps["tone"]; state: string }[] = [
  { name: "Website", tone: "success", state: "Operational" },
  { name: "Payments", tone: "warning", state: "Slower than usual" },
  { name: "Search", tone: "error", state: "Not available" },
  { name: "Email", tone: "info", state: "Maintenance on Sunday" },
];

export default function StatusServices() {
  return (
    <ul className="w-full max-w-md divide-y divide-border rounded-lg border border-border bg-card">
      {services.map(({ name, tone, state }) => (
        <li key={name} className="flex flex-wrap justify-between gap-x-6 gap-y-1 px-4 py-3 text-sm">
          <span className="font-medium">{name}</span>
          <Status variant="icon" tone={tone} className="font-normal">
            {state}
          </Status>
        </li>
      ))}
    </ul>
  );
}
