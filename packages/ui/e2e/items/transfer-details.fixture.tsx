import { TransferDetails } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <TransferDetails
      name="Lindenhof Garden Supplies and Tree Nursery"
      iban="DE89 3704 0044 0532 0130 00"
      amount="64.90"
      currency="EUR"
      locale="en-IE"
      reference="RF18539007547034"
    />,
  );
}
