import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "form-drawer",
  category: "app-templates",
  family: "work-forms",
  title: "Quick Create Drawer",
  description: "A short form that opens over the list, saves, and can begin the next one at once.",
  keywords: ["quick add", "create", "new", "drawer", "dialog", "expenses", "form"],
  makeItYours: [
    {
      text: "The words, the list and the choices are in the data file, and the fields in `form-drawer-form.tsx`. Keep them to what somebody knows at once. What can wait goes under More details, which opens by itself when something in it is wrong.",
    },
    {
      text: "`onAdd` gets the values and the receipt. Answer with the new expense as your server has it, or with its id alone. When it didn't work, answer with `ok: false` and a `message`, or with `errors` by the names of the fields. The form stays with everything in it.",
      code: `async function add(values, receipt) {
  const body = new FormData();
  body.set("expense", JSON.stringify(values));
  if (receipt) body.set("receipt", receipt);
  const answer = await fetch("/api/expenses", { method: "POST", body });
  // 422: { ok: false, errors: { amount: "More than the budget has left." } }
  if (answer.ok || answer.status === 422) return answer.json();
  return { ok: false, message: "The server can't take it now. Try again later." };
}`,
    },
    {
      text: "`onUndo` gets the expense that was added last and takes it out again. Undo is only offered with it, and only when `onAdd` answered with an id.",
      code: `async function undo(expense) {
  const answer = await fetch("/api/expenses/" + expense.id, { method: "DELETE" });
  return { ok: answer.ok };
}`,
    },
    {
      text: 'With `as="dialog"` the form stands in the middle, for a page without a list beside it. On a phone it then comes from below.',
      code: '<FormDrawer as="dialog" onAdd={add} onUndo={undo} />',
    },
    {
      text: "`hash` gives the open form an address, so that a link can lead to it and Back closes it.",
      code: '<FormDrawer hash="new" onAdd={add} />',
    },
    {
      text: "`receiptFrom` is the amount from which a receipt is needed. `null` asks for none.",
    },
  ],
  keyboard: [
    { keys: "Enter", action: "In a field of one line adds, as the button does." },
    { keys: "Escape", action: "Closes the form. It asks first when something was typed." },
    { keys: "Tab", action: "Stays in the open form, and goes round in it." },
  ],
  accessibility:
    "The form is a modal dialog named by its title. The focus starts in its first field and goes back to the button that opened it. What was added is said once, and Undo stands beside it. When Undo is done the focus stays at that line. With Add another the focus is in the first field again, so that many go in without the mouse. The list is a table whose first column names each row.",
  motion:
    "The drawer slides in from the end, and the new row is lit until its colour fades. With reduced motion both are simply there.",
} as const satisfies Item;
