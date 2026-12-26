"use client";

import { DiffViewer } from "glowyx-ui";
import { useState } from "react";

const patch = `diff --git a/src/cart/total.ts b/src/cart/total.ts
index 3f1c2aa..8b0d4e1 100644
--- a/src/cart/total.ts
+++ b/src/cart/total.ts
@@ -12,9 +12,10 @@ export interface Line {
 }
 
 export function total(lines: Line[], voucher?: Voucher) {
-  let sum = 0;
-  for (const line of lines) sum += line.price * line.count;
-  if (voucher) sum = sum - voucher.amount;
+  const sum = lines.reduce((all, line) => all + line.price * line.count, 0);
+  if (!voucher) return sum;
+  // A voucher that is worth more than the cart leaves nothing to pay.
+  return Math.max(0, sum - voucher.amount);
-  return sum;
 }
 
 export function count(lines: Line[]) {
@@ -48,4 +49,4 @@ export function count(lines: Line[]) {
 export const empty: Cart = {
   lines: [],
-  currency: "EUR",
+  currency: undefined,
 };
diff --git a/src/cart/voucher.test.ts b/src/cart/voucher.test.ts
new file mode 100644
index 0000000..a1f09c3
--- /dev/null
+++ b/src/cart/voucher.test.ts
@@ -0,0 +1,5 @@
+import { total } from "./total";
+
+it("never goes below nothing", () => {
+  expect(total([{ price: 5, count: 1 }], { amount: 20 })).toBe(0);
+});
diff --git a/docs/vouchers.md b/docs/gift-cards.md
similarity index 100%
rename from docs/vouchers.md
rename to docs/gift-cards.md
`;

export default function DiffViewerPatch() {
  const [viewed, setViewed] = useState<string[]>([]);
  return <DiffViewer patch={patch} collapsible viewed={viewed} onViewedChange={setViewed} />;
}
