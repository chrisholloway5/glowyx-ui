import { TraceChart } from "glowyx-ui";

const spans = [
  { id: "1", name: "POST /checkout", start: 0, end: 486, group: "web" },
  { id: "2", parentId: "1", name: "Check session", start: 6, end: 38, group: "accounts" },
  { id: "3", parentId: "1", name: "Price the basket", start: 42, end: 128, group: "basket" },
  { id: "4", parentId: "3", name: "SELECT items", start: 48, end: 71, group: "database" },
  { id: "5", parentId: "3", name: "SELECT discounts", start: 74, end: 119, group: "database" },
  { id: "6", parentId: "1", name: "Take payment", start: 134, end: 431, group: "payments" },
  { id: "7", parentId: "6", name: "Ask the bank", start: 142, end: 412, group: "payments" },
  { id: "8", parentId: "1", name: "Save order", start: 436, end: 470, group: "basket" },
  { id: "9", parentId: "8", name: "INSERT order", start: 440, end: 466, group: "database" },
];

const groups = [
  { value: "web", label: "Web" },
  { value: "accounts", label: "Accounts" },
  { value: "basket", label: "Basket" },
  { value: "payments", label: "Payments" },
  { value: "database", label: "Database" },
];

export default function TraceChartBasic() {
  return (
    <TraceChart
      spans={spans}
      groups={groups}
      label="One checkout through five services"
      className="w-full max-w-3xl"
    />
  );
}
