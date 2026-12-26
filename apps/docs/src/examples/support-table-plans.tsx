import { SupportTable, type SupportTableRow } from "glowyx-ui";

const plans = [
  { id: "solo", label: "Solo" },
  { id: "team", label: "Team" },
  { id: "company", label: "Company" },
];

const week = "Kept for a week, then deleted.";
const features: SupportTableRow[] = [
  {
    id: "pages",
    group: "Work",
    label: "Pages without a limit",
    cells: { solo: "yes", team: "yes", company: "yes" },
  },
  {
    id: "history",
    group: "Work",
    label: "Older versions",
    cells: { solo: { state: "partly", note: week }, team: "yes", company: "yes" },
  },
  {
    id: "guests",
    group: "Work",
    label: "Guests",
    cells: {
      solo: "no",
      team: { state: "partly", note: "Up to five at a time." },
      company: "yes",
    },
  },
  {
    id: "sign-in",
    group: "Safety",
    label: "Your own sign-in",
    cells: { solo: "no", team: "no", company: { state: "yes", since: "2024" } },
  },
  {
    id: "log",
    group: "Safety",
    label: "Log of all that happens",
    cells: { solo: "no", team: { state: "partly", note: week }, company: "yes" },
  },
];

export default function SupportTablePlans() {
  return (
    <SupportTable label="What each plan holds" columns={plans} rows={features} notes="popover" />
  );
}
