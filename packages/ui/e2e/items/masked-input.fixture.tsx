import { MaskedInput, masks } from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <form aria-label="Payment" style={{ width: 300, padding: 20 }}>
    <MaskedInput aria-label="IBAN" name="iban" mask={masks.iban} uppercase guide="rest" />
    <button type="submit">Send</button>
  </form>,
);
