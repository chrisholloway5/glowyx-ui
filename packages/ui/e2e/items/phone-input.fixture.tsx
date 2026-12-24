import { PhoneInput } from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <form aria-label="Contact" style={{ width: 340, padding: 20 }}>
    <PhoneInput
      aria-label="Phone"
      name="phone"
      locale="en"
      defaultCountry="DE"
      defaultValue="+49301234567"
    />
    <button type="submit">Send</button>
  </form>,
);
