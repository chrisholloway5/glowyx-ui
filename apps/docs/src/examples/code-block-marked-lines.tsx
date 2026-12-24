import { CodeBlock } from "glowyx-ui";

const query = `const { data, error } = await fetchOrders({
  status: "open",
  limit: 50,
  signal: controller.signal,
});`;

const change = ` export function total(items: Item[]) {
-  return items.reduce((sum, item) => sum + item.price, 0);
+  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
 }`;

export default function CodeBlockMarkedLines() {
  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <CodeBlock code={query} language="ts" title="orders.ts" lineNumbers markLines="4" />
      <CodeBlock code={change} language="ts" title="total.ts" diff />
      <CodeBlock
        code={query}
        language="ts"
        label="The same call, with its filter in focus"
        markLines="2-3"
        markTone="focus"
      />
    </div>
  );
}
