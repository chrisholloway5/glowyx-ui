// A fault with a long trace, for error-details.spec.ts.
import { ErrorDetails } from "glowyx-ui";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    faultReport?: string;
  }
}

const error = new Error("The order 123456789012 of ana@example.com couldn't be read");
const at =
  "at read (https://example.com/assets/a-very-long-folder-name-that-never-ends/orders.js:12:345)";
// Long enough that the box with the report scrolls, and is a stop of the Tab key.
error.stack = `${error.name}: ${error.message}\n${`    ${at}\n`.repeat(30)}`;

createRoot(document.getElementById("root") as HTMLElement).render(
  <ErrorDetails
    data-testid="fault"
    code="4F2A"
    error={error}
    at="2026-12-24T10:40:00Z"
    locale="en-US"
    timeZone="UTC"
    onSend={async (report) => {
      await new Promise((done) => setTimeout(done, 50));
      window.faultReport = report;
    }}
  />,
);
