import {
  ToolCall,
  ToolCallContent,
  ToolCallInput,
  ToolCallOutput,
  ToolCallTrigger,
} from "glowyx-ui";
import { PackageSearchIcon } from "lucide-react";

const orders = [
  { id: 1042, total: "€120.00", state: "sent", items: ["Lamp", "Bulb, warm white"] },
  { id: 1039, total: "€34.50", state: "delivered", items: ["Tray"] },
];

export default function ToolCallBasic() {
  return (
    <ToolCall name="search_orders" status="done" defaultOpen className="w-full max-w-xl">
      <ToolCallTrigger
        icon={<PackageSearchIcon />}
        title="Searched the orders"
        summary="2 orders"
        startedAt="2026-12-24T09:00:00Z"
        endedAt="2026-12-24T09:00:03Z"
      />
      <ToolCallContent>
        <ToolCallInput value={{ customer: "Ada Berg", since: "2026-11-01" }} />
        <ToolCallOutput value={orders} />
      </ToolCallContent>
    </ToolCall>
  );
}
