import { SupportTable, type SupportTableColumn, type SupportTableRow } from "glowyx-ui";

const browsers: SupportTableColumn[] = [
  { id: "chrome", label: "Chrome" },
  { id: "edge", label: "Edge" },
  { id: "firefox", label: "Firefox" },
  { id: "safari", label: "Safari" },
  { id: "kiosk", label: "Our kiosk" },
];

const features: SupportTableRow[] = [
  {
    id: "grid",
    label: "Grid layout",
    cells: {
      chrome: { state: "yes", since: "57" },
      edge: { state: "yes", since: "79" },
      firefox: { state: "yes", since: "52" },
      safari: { state: "yes", since: "10.1" },
      kiosk: "yes",
    },
  },
  {
    id: "container-queries",
    label: "Container queries",
    description: "Styles by the size of a box",
    cells: {
      chrome: { state: "yes", since: "105" },
      edge: { state: "yes", since: "105" },
      firefox: { state: "yes", since: "110" },
      safari: { state: "yes", since: "16" },
      kiosk: "unknown",
    },
  },
  {
    id: "view-transitions",
    label: "View transitions",
    cells: {
      chrome: { state: "yes", since: "126" },
      edge: { state: "yes", since: "126" },
      firefox: {
        state: "partly",
        since: "144",
        note: "Only within one page, not from one page to the next.",
      },
      safari: { state: "yes", since: "18.2" },
      kiosk: "no",
    },
  },
  {
    id: "bluetooth",
    label: "Web Bluetooth",
    cells: {
      chrome: { state: "yes", since: "56" },
      edge: { state: "yes", since: "79" },
      firefox: "no",
      safari: "no",
      kiosk: "no",
    },
  },
];

export default function SupportTableBasic() {
  return (
    <SupportTable
      label="What browsers can do"
      columns={browsers}
      rows={features}
      share={{ chrome: 58.2, edge: 9.4, firefox: 6.1, safari: 21.5 }}
    />
  );
}
