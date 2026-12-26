import {
  Badge,
  Form,
  Input,
  MenuItem,
  PaymentMark,
  PaymentMethod,
  PaymentMethodActions,
  PaymentMethodPanel,
  PaymentMethodPicker,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

/** A form whose card number is typed into a frame, as at a payment provider's. */
function Pay() {
  const [sent, setSent] = useState("");
  return (
    <Form
      id="pay"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(new URLSearchParams([...new FormData(event.currentTarget)] as never).toString());
      }}
    >
      <PaymentMethodPicker name="way" defaultValue="card" variant="rows">
        <PaymentMethod value="card" title="Card">
          <PaymentMethodPanel>
            <p>We take all cards.</p>
            <iframe
              title="Card number"
              style={{ height: 40, width: "100%", border: 0 }}
              srcDoc="<!doctype html><title>Card number</title><input aria-label='Card number'>"
            />
            <Input name="holder" aria-label="Name on the card" />
            <div style={{ height: 300 }}>A lot more of the provider's own.</div>
          </PaymentMethodPanel>
        </PaymentMethod>
        <PaymentMethod value="bank" title="Direct debit">
          <PaymentMethodPanel>
            <Input name="iban" aria-label="IBAN" required />
          </PaymentMethodPanel>
        </PaymentMethod>
        <PaymentMethod value="invoice" title="Invoice" />
      </PaymentMethodPicker>
      <button type="submit">Send</button>
      <output>{sent}</output>
    </Form>
  );
}

function Saved() {
  const [saved, setSaved] = useState(["4242", "1881"]);
  return (
    <section id="saved">
      <PaymentMethodPicker aria-label="Saved">
        {saved.map((digits) => (
          <PaymentMethod
            key={digits}
            value={digits}
            title="Debit card"
            detail={`Ends in ${digits}`}
          >
            <PaymentMethodActions>
              <MenuItem>Rename</MenuItem>
              <MenuItem onClick={() => setSaved((all) => all.filter((each) => each !== digits))}>
                Remove
              </MenuItem>
            </PaymentMethodActions>
          </PaymentMethod>
        ))}
        <PaymentMethod value="new" title="Another card" />
      </PaymentMethodPicker>
    </section>
  );
}

/** Long words and large numbers, in a column of 220 pixels. */
function Narrow() {
  const long = "WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW";
  return (
    <section id="narrow" style={{ width: 220 }}>
      <PaymentMethodPicker aria-label="Narrow" currency="EUR" locale="en-IE" defaultValue="long">
        <PaymentMethod
          value="long"
          title={long}
          detail={`Ends in ${long}`}
          mark={<PaymentMark kind="card" />}
          badge={<Badge>The one you use most</Badge>}
          fee="1234567.89"
          status="declined"
          message="https://example.com/what-to-do-when-your-bank-declines-a-payment"
        >
          <PaymentMethodActions>
            <MenuItem>Remove</MenuItem>
          </PaymentMethodActions>
          <PaymentMethodPanel>{long}</PaymentMethodPanel>
        </PaymentMethod>
        <PaymentMethod value="arabic" title="الدفع عند الاستلام" detail="نقدًا" fee={2} />
      </PaymentMethodPicker>
    </section>
  );
}

/** A name beside a mark, as most shops have it. */
function Marked() {
  return (
    <section id="marked">
      <PaymentMethodPicker aria-label="Marked" currency="EUR" locale="en-IE">
        <PaymentMethod
          value="invoice"
          title="Buy now, pay later"
          mark={<PaymentMark kind="invoice" />}
          fee="1.50"
        />
        <PaymentMethod value="card" title="Debit card" mark={<PaymentMark kind="card" />} />
      </PaymentMethodPicker>
    </section>
  );
}

function App() {
  return (
    <main style={{ display: "grid", gap: 40, padding: 16, maxWidth: 480 }}>
      <Pay />
      <Saved />
      <Narrow />
      <Marked />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
