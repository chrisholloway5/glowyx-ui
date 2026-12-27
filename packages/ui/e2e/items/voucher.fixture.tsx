import {
  Voucher,
  VoucherAction,
  VoucherCode,
  VoucherTerms,
  VoucherTitle,
  VoucherValue,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

function App() {
  return (
    <div style={{ display: "grid", gap: 16, padding: 16 }}>
      <Voucher id="offer" until="2099-05-31" timeZone="Europe/Dublin" locale="en-IE">
        <VoucherValue percent={15} />
        <VoucherTitle>Spring coats</VoucherTitle>
        <VoucherTerms>From €40, on coats only</VoucherTerms>
        <VoucherCode />
        <VoucherAction onCollect={() => ({ code: "SPRING15" })} />
      </Voucher>
      <Voucher id="gift" kind="gift-card" currency="EUR" locale="en-IE" style={{ maxWidth: 240 }}>
        <VoucherValue amount="50.00" />
        <VoucherTitle>Gift card</VoucherTitle>
        <VoucherCode value="GIFT-9KQ2-71XM-4F2A" />
      </Voucher>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
