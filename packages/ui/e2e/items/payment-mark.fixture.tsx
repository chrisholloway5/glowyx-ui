import { PaymentMark, PaymentMarks } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const picture = (width: number, height: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="rgb(0,120,60)"/></svg>`,
  )}`;

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ padding: 20 }}>
    <PaymentMark label="Broken">
      <img alt="" src="data:image/png;base64,AAAA" />
    </PaymentMark>{" "}
    <PaymentMark label="Missing">
      <img alt="" src="http://shop.test/missing.svg" width={300} height={100} />
    </PaymentMark>{" "}
    <PaymentMark label="Wide">
      <img alt="" src={picture(300, 60)} />
    </PaymentMark>{" "}
    <PaymentMark label="High">
      <img alt="" src={picture(60, 300)} />
    </PaymentMark>{" "}
    <PaymentMark label="Drawn" variant="mono">
      <svg viewBox="0 0 38 24" aria-hidden="true">
        <circle cx="19" cy="12" r="6" fill="rgb(0,120,60)" />
      </svg>
    </PaymentMark>{" "}
    <PaymentMark label="Letters" initials="WXMW" />
    <div data-testid="narrow" style={{ width: 120 }}>
      <PaymentMarks max={3}>
        <PaymentMark label="Card" />
        <PaymentMark label="Bank" kind="bank" />
        <PaymentMark label="Cash" kind="cash" />
        <PaymentMark label="Invoice" kind="invoice" />
      </PaymentMarks>
    </div>
  </main>,
);
