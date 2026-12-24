import { CountrySelect } from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <form
    aria-label="Address"
    style={{ display: "grid", gap: 20, justifyItems: "start", padding: 20 }}
  >
    <div style={{ width: 320 }}>
      <CountrySelect aria-label="Country" name="country" locale="en" defaultValue="PT" />
    </div>
    <div style={{ width: 96 }}>
      <CountrySelect aria-label="Code" display="code" locale="en" defaultValue="SE" />
    </div>
    <button type="reset">Start again</button>
  </form>,
);
